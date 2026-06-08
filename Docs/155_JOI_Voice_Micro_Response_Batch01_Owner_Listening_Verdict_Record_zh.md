# Doc 155 — JOI 语音 Micro-Response Batch 01 真实资产 Owner 试听判定记录

# Doc 155 — JOI Voice Micro-Response Batch 01 Real-Asset Owner Listening Verdict Record

> 文档类型：operational Owner 试听判定记录（docs-only，非 DEC，无代码实现）。
> Document type: operational Owner listening verdict record (docs-only, not a DEC, no code implementation).

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH01-OWNER-LISTEN-VERDICT-RECORD`。记录 Owner 在本地审听界面对 Batch 01 真实资产 audition 列表（23 条）亲耳试听后给出的判定，闭合 Doc 153 中保持 PENDING 的 Owner 试听结果。

`WP-VOICE-MICRO-RESPONSE-BATCH01-OWNER-LISTEN-VERDICT-RECORD`. Records the verdict the Owner gave after listening by ear to the Batch 01 real-asset audition list (23 assets) in the local audition interface, closing the Owner listening result that Doc 153 left PENDING.

---

## 2. 状态 / Status

COMPLETED（docs-only 判定记录）。Owner 判定：23 条全部 `pass`。

COMPLETED (docs-only verdict record). Owner verdict: all 23 assets `pass`.

这是仅针对所列 23 条真实资产的 Owner 试听判定。这不意味着所有 micro-response 资产被接受；不满足更广覆盖 gate；不授权运行时播放；不授权生产 default-on 播放；不覆盖 DEC-111 覆盖要求。

This is an Owner listening verdict for the 23 listed real assets only. It does not mean all micro-response assets are accepted; does not satisfy the broader coverage gate; does not authorize runtime playback; does not authorize production default-on playback; does not override DEC-111 coverage requirements.

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI。docs-only；不改 `src/**`/`tests/**`/`public/**`。Owner 通过运行于 `http://127.0.0.1:8896/` 的本地 dev-only 审听界面手动逐条试听（无 autoplay，手动点击播放）。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI. Docs-only; changes no `src/**`/`tests/**`/`public/**`. The Owner listened manually, asset by asset, through the local dev-only audition interface running at `http://127.0.0.1:8896/` (no autoplay, manual click to play).

---

## 4. 基线 / Baseline

`bea13ab docs(voice): record micro-response real asset audition`（= `origin/main`，Doc 153 之后）。

`bea13ab docs(voice): record micro-response real asset audition` (= `origin/main`, after Doc 153).

---

## 5. 范围 / Scope

本 WP 仅做一件事：把 Owner 对 Batch 01 真实资产 audition 列表（23 条）的亲耳试听判定 docs-only 落档。不做运行时变更、不做 registry 运行时状态变更、不授权播放、不计算覆盖 gate 是否达标（留给后续 WP）。

This WP does exactly one thing: record, docs-only, the Owner's by-ear listening verdict for the Batch 01 real-asset audition list (23 assets). No runtime change, no registry runtime-state mutation, no playback authorization, and no computation of whether the coverage gate is met (deferred to a follow-up WP).

---

## 6. Owner 判定输入 / Owner verdict input

Owner 已在本地审听界面手动试听完整 Batch 01 真实资产 audition 列表，并明确给出：`all pass`（全部通过）。据此，当前界面所列 23 条资产全部记为 Owner 已试听且判定 `pass`。

The Owner manually listened to the full Batch 01 real-asset audition list in the local audition interface and explicitly stated: `all pass`. Accordingly, all 23 assets currently shown in the interface are recorded as Owner-listened and verdict `pass`.

---

## 7. 审听界面证据 / Audition interface evidence

本地 dev-only 审听服务器运行于 `http://127.0.0.1:8896/`（返回 `200`），复用既有只读音频路由代码 `handleAudioRequest`（`src/websocket/audioRoute.ts`，未改），按 9 个类别分组展示 23 条已 staged 资产，每条带 `<audio controls preload="metadata">`（无 autoplay）。旧的单条服务器在被全量列表服务器取代时已主动停止，属预期。资产在浏览器中确认可解码（`readyState=4`、`duration` 正常）。

The local dev-only audition server runs at `http://127.0.0.1:8896/` (returns `200`), reusing the existing read-only audio route code `handleAudioRequest` (`src/websocket/audioRoute.ts`, unchanged), showing 23 staged assets grouped into 9 categories, each with `<audio controls preload="metadata">` (no autoplay). The old single-asset server was intentionally stopped when replaced by the full-list server, as expected. The assets were confirmed decodable in the browser (`readyState=4`, valid `duration`).

---

## 8. 资产列表来源 / Asset list source

23 条来源 = `Docs/153`（MRX-PRE-001 真实资产 audition 结果）+ 审听界面清单（由 `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` 的 23 条 `OWNER_AUDIO_ACCEPTED` 条目派生）。每条均经精确 OPC 路径取回、sha256 与 registry 逐字节核验（23/23 一致）、经既有受治理 staging 链落入被 Git 忽略的 `artifacts/tts-audio/micro_response_dev/<registry_id>.wav`。下表字段取自 registry / staged 件，未臆造。

The 23 assets come from `Docs/153` (the MRX-PRE-001 real-asset audition result) plus the audition interface list (derived from the 23 `OWNER_AUDIO_ACCEPTED` entries in `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json`). Each was fetched from its exact OPC path, sha256-verified byte-for-byte against the registry (23/23 match), and staged via the existing governed chain into the Git-ignored `artifacts/tts-audio/micro_response_dev/<registry_id>.wav`. The table fields below are taken from the registry / staged files, not invented.

---

## 9. 逐资产判定表 / Per-asset verdict table

所有 23 条：Owner listened = yes，verdict = pass，runtime_ready = no，product_acceptance_scope = Batch 01 audition only。安全 URL = `/audio/tts-audio/micro_response_dev/<registry_id>.wav`。

All 23: Owner listened = yes, verdict = pass, runtime_ready = no, product_acceptance_scope = Batch 01 audition only. Safe URL = `/audio/tts-audio/micro_response_dev/<registry_id>.wav`.

| # | registry id | phrase 短语 | category 类别 | bytes | sha256 (前 24 / first 24) | verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | MRX-PRE-001 | 我在。 | presence | 73040 | `050b78c3f6a725e7e9f22e88` | pass |
| 2 | MRX-PRE-002 | 在呢 | presence | 96044 | `a64fcb5ef5830926c993baf1` | pass |
| 3 | MRX-PRE-003 | 嗯，我在 | presence | 96044 | `2195c1b0d02b0644c8993849` | pass |
| 4 | MRX-CON-001 | 慢慢说 | continue | 73004 | `6dcea0223a8bee9bac4fc4cb` | pass |
| 5 | MRX-CON-002 | 我听着 | continue | 53804 | `502d1331aac45393ca1be682` | pass |
| 6 | MRX-CON-003 | 你说 | continue | 49964 | `fe6dff5c7b3606f365eb349c` | pass |
| 7 | MRX-REA-001 | 没关系 | reassurance | 84524 | `98a7660f38bf6d0b86c4001e` | pass |
| 8 | MRX-REA-002 | 不用急 | reassurance | 126764 | `628193c686e9dfe9c5276e4a` | pass |
| 9 | MRX-REA-003 | 不急 | reassurance | 57644 | `a00a08b241e380fcbc0f1736` | pass |
| 10 | MRX-ACK-001 | 嗯 | acknowledgement | 63404 | `e3c219ef4404930560fc1149` | pass |
| 11 | MRX-ACK-002 | 嗯嗯 | acknowledgement | 73342 | `510852c0dd9c8ae8416ddb41` | pass |
| 12 | MRX-ACK-003 | 好 | acknowledgement | 25250 | `b79960482529f48c2b7e5887` | pass |
| 13 | MRX-EMO-001 | 听起来有点难受 | emotional_holding | 137416 | `c92190bf2b7ba42ae7553e91` | pass |
| 14 | MRX-EMO-002 | 这不容易 | emotional_holding | 134444 | `3b9b0255dad08199dc484820` | pass |
| 15 | MRX-EMO-003 | 辛苦了 | emotional_holding | 119084 | `71eff3709f41fd2d3c98b168` | pass |
| 16 | MRX-THK-001 | 我想想 | thinking | 101804 | `7b00c8fbee8857abaa16421d` | pass |
| 17 | MRX-THK-002 | 让我理解一下 | thinking | 74924 | `ef6108987e30357739ffd110` | pass |
| 18 | MRX-TRN-001 | 我们慢慢来 | soft_transition | 103724 | `a97b038ba43bf00fe1f7357a` | pass |
| 19 | MRX-TRN-002 | 先这样也可以 | soft_transition | 74924 | `846bd93a60ba295d9660c88d` | pass |
| 20 | MRX-BND-001 | 我们先停一下 | gentle_boundary | 58388 | `8b67a5b3031b08340e6e6ef4` | pass |
| 21 | MRX-BND-002 | 先缓一缓 | gentle_boundary | 101804 | `69083bc2be7caa67e074b856` | pass |
| 22 | MRX-RPR-001 | 刚刚我可能没接住 | repair | 117164 | `c86d0a58fa451b0e5c690581` | pass |
| 23 | MRX-RPR-002 | 我再听你说一遍 | repair | 103724 | `7a0e37640a783fef83764fae` | pass |

合计 / Totals：pass 23 · reject 0 · reroll 0 · blocked 0 · 全部 Owner listened = yes · 全部 runtime_ready = no。所有字段均有记录，无 `not recorded` 项。

Totals: pass 23 · reject 0 · reroll 0 · blocked 0 · all Owner listened = yes · all runtime_ready = no. All fields are recorded; no `not recorded` entries.

---

## 10. 验收范围 / Acceptance scope

Owner verdict: 23 条 Batch 01 audition 资产全部 pass。Acceptance scope: 仅 Batch 01 音频 audition。这是「Owner 已亲耳试听并对 audio 质量认可」级别的验收，限定于这 23 条资产，不外推。

Owner verdict: pass for all 23 Batch 01 audition assets. Acceptance scope: Batch 01 audio audition only. This is acceptance at the level of "the Owner has listened by ear and approves the audio quality", limited to these 23 assets, not extrapolated.

---

## 11. 覆盖 gate 状态 / Coverage gate status

23 条通过是有意义的进展，但本判定**不自动满足** DEC-111 的首个运行时重审 gate。DEC-111 / Doc 129–130 的首批 gate 目标为「至少约 30 条已接受/已保留的评审变体」（30–50 区间）。当前由本 WP 确认通过的计数为 23（< 30），故首个运行时重审 gate **未达标**，除非后续 WP 显式核算已接受计数与类别分布。本判定不改变任何 registry 运行时状态。

23 passed assets are meaningful progress, but this verdict does **not automatically satisfy** the first DEC-111 runtime-reconsideration gate. The first-batch gate target in DEC-111 / Doc 129–130 was "at least ~30 accepted/retained reviewed variants" (the 30–50 range). The count confirmed passed by this WP is 23 (< 30), so the first runtime-reconsideration gate is **not met** unless a future WP explicitly counts and verifies the accepted count and category distribution. This verdict changes no registry runtime state.

---

## 12. 已接受的内容 / What is accepted

仅：上述 23 条 Batch 01 真实资产在 dev-only 手动 audition 下的 Owner 音频质量试听判定 = pass。这把 Doc 153 中 MRX-PRE-001 的 Owner 试听结果从 PENDING 闭合为 pass，并对其余 22 条给出同级 pass。

Only: the Owner audio-quality listening verdict = pass, under dev-only manual audition, for the 23 Batch 01 real assets above. This closes the Owner listening result for MRX-PRE-001 (PENDING in Doc 153) to pass, and gives the same-level pass to the other 22.

---

## 13. 未被接受的内容 / What is not accepted

更广 micro-response 覆盖仍未被完整接受；非产品级验收；非运行时播放就绪；非 roadshow 就绪；未对这 23 条之外的任何资产做任何声明；未把任何资产提升为 registry「accepted/retained 运行时状态」（需独立 DEC）。

Broader micro-response coverage is still not fully accepted; not product-wide acceptance; not runtime playback readiness; not roadshow readiness; no claim about any asset beyond these 23; no promotion of any asset into a registry "accepted/retained runtime state" (requires a separate DEC).

---

## 14. 运行时播放状态 / Runtime playback status

未授予。运行时播放仍被阻塞，受 DEC-111 覆盖 gate + 独立的运行时播放 DEC + S5 AEC/DEC-117 共同约束。本 pass 判定不解锁任何运行时播放。

Not granted. Runtime playback remains blocked, jointly gated by the DEC-111 coverage gate + a separate runtime-playback DEC + S5 AEC/DEC-117. This pass verdict unlocks no runtime playback.

---

## 15. 产品就绪状态 / Product readiness status

未声明。本判定是 dev-only 手动 audition 的 Owner 主观音质认可，不构成产品就绪、不构成覆盖充分、不构成运行时可用性。

Not claimed. This verdict is the Owner's subjective audio-quality approval under dev-only manual audition; it constitutes no product readiness, no coverage sufficiency, and no runtime availability.

---

## 16. 剩余缺口 / Remaining gaps

(a) 已接受计数 23 < 首个 gate 约 30，需扩充更多已评审/已接受变体；(b) 覆盖 gate 达标与否需独立核算（计数 + 类别分布）；(c) pass 判定如何提升 registry 运行时状态需 DEC；(d) 运行时播放仍需运行时播放 DEC + S5 AEC/DEC-117 + 覆盖/DEC-111。

(a) The accepted count 23 < the first gate of ~30, so more reviewed/accepted variants are needed; (b) whether the coverage gate is met requires a separate computation (count + category distribution); (c) how pass verdicts promote registry runtime state requires a DEC; (d) runtime playback still requires a runtime-playback DEC + S5 AEC/DEC-117 + coverage/DEC-111.

---

## 17. 下一步建议 WP / Recommended next WP

首选 `WP-VOICE-MICRO-RESPONSE-BATCH01-ACCEPTED-ASSET-REGISTRY-PROMOTION-DEC`：由治理决定 pass 判定如何把资产提升为 registry「accepted/retained」状态——pass 判定不应在无 DEC 的情况下静默变更 registry 运行时状态。其次 `WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-CALCULATION`：核算已接受计数/类别分布是否满足 DEC-111 gate。

Preferred: `WP-VOICE-MICRO-RESPONSE-BATCH01-ACCEPTED-ASSET-REGISTRY-PROMOTION-DEC` — let governance decide how pass verdicts promote assets into a registry "accepted/retained" state; pass verdicts should not silently mutate registry runtime state without a DEC. Alternatively: `WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-CALCULATION` — compute whether the accepted count / category distribution meets the DEC-111 gates.

---

## 18. Redlines / 红线

docs-only：未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`；未启用运行时播放；未声明产品就绪；未变更任何 registry 运行时状态；未提交音频/模型/二进制；未臆造 Owner 判定（仅记录 Owner 明确给出的 `all pass`，且仅限审听界面所列 23 条）；未重启 HIMO 8891；未发 roadshow 信号；未触 Walla WEM；未改 Google Drive mirror；未改 DEC-105/111/117/119/120 边界。

Docs-only: changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`; enabled no runtime playback; claimed no product readiness; mutated no registry runtime state; committed no audio/model/binary; invented no Owner verdict (recorded only the Owner's explicit `all pass`, limited to the 23 assets shown in the audition interface); did not restart HIMO 8891; sent no roadshow signal; did not touch Walla WEM; did not edit the Google Drive mirror; changed no DEC-105/111/117/119/120 boundary.

---

## 19. 参考 / References

- `Docs/153_JOI_Voice_Micro_Response_Real_Asset_Audible_Audition_Result_zh.md`（MRX-PRE-001 真实资产 audition 结果；本记录闭合其 PENDING）。
- `Docs/152_JOI_Voice_Micro_Response_Real_Asset_Audible_Audition_Record_zh.md`（audition 准备/阻塞前置）。
- `Docs/146/147`（DEC-119/120，client-visible 音频契约 + 受控 dev-only 可听 smoke）；`Docs/144`（DEC-117，AEC-free 安全包络）。
- `Docs/129/130`（DEC-111，覆盖扩充计划 + 覆盖矩阵，首批 gate ~30）。
- `Docs/133/134/135`（Batch 01 文本/合成/试听与 reroll）；`Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json`（23 条 `OWNER_AUDIO_ACCEPTED` 条目）。
- 本地审听界面 `http://127.0.0.1:8896/`（dev-only，无 autoplay，复用既有只读音频路由）。
- 基线 `bea13ab`。

- `Docs/153_JOI_Voice_Micro_Response_Real_Asset_Audible_Audition_Result_zh.md` (MRX-PRE-001 real-asset audition result; this record closes its PENDING).
- `Docs/152_JOI_Voice_Micro_Response_Real_Asset_Audible_Audition_Record_zh.md` (audition prep/blocker predecessor).
- `Docs/146/147` (DEC-119/120, client-visible audio contract + controlled dev-only audible smoke); `Docs/144` (DEC-117, AEC-free safe envelope).
- `Docs/129/130` (DEC-111, coverage expansion plan + coverage matrix, first gate ~30).
- `Docs/133/134/135` (Batch 01 text/synthesis/listening and reroll); `Docs/Voice_Assets/micro_response_asset_registry.batch01.v1.json` (23 `OWNER_AUDIO_ACCEPTED` entries).
- The local audition interface `http://127.0.0.1:8896/` (dev-only, no autoplay, reusing the existing read-only audio route).
- Baseline `bea13ab`.
