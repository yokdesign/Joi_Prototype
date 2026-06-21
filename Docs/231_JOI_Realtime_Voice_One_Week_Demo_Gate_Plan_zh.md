# JOI Realtime Voice One-Week Demo Gate Plan
# JOI 实时语音一周 Demo Gate 冲刺计划

| 字段 / Field | 内容 / Value |
| --- | --- |
| 文档编号 / Doc ID | 231 |
| 文件 / File | `Docs/231_JOI_Realtime_Voice_One_Week_Demo_Gate_Plan_zh.md` |
| WP | `WP-JOI-REALTIME-VOICE-ONE-WEEK-DEMO-GATE-PLAN-01` |
| 状态 / Status | Draft / Sprint Gate Plan |
| 类型 / Type | docs-only / one-week critical path / demo-gate-governance |
| 基线 / Baseline | `5a46e7cc8e1f1fae861b509b1b56da6e770a7e3c` |
| 父文档 / Parent doc | `Docs/230_JOI_Realtime_Voice_Product_System_Plan_zh.md` |
| 最新预期提交 / Latest expected commit | `5a46e7c docs(voice): add realtime voice product system plan` |
| 执行侧 / Execution side | Win11 / Cursor / Codex -> Remote SSH -> HIMO-KL-JOI |
| 仓库 / Repo | `/home/agent/Joi_Prototype` |
| 代码影响 / Code impact | None |
| 运行时影响 / Runtime impact | None |

本文档是 Doc 230 的一周 critical-path extraction。Doc 230 仍是 JOI realtime voice 的 product-system master plan；本文档只定义未来一周为了拿到一个明显更接近实时交流的 single-Owner、controlled-environment、evidence-backed voice demo gate，应优先推进哪些 WP、砍掉哪些诱人但不该做的范围、以及每天怎么判断继续或暂停。

This document is the one-week critical-path extraction from Doc 230. Doc 230 remains the product-system master plan for JOI realtime voice; this document only defines which WPs should be prioritized during the next week to reach a visibly better single-Owner, controlled-environment, evidence-backed voice demo gate, which tempting scopes must be cut, and how each day should decide whether to continue or pause.

## 1. Status / Scope

状态：Draft / Sprint Gate Plan。类型：docs-only / one-week critical path / demo-gate-governance。基线：`5a46e7cc8e1f1fae861b509b1b56da6e770a7e3c`。父文档：`Docs/230_JOI_Realtime_Voice_Product_System_Plan_zh.md`。

相关 DEC：DEC-144 Presence audible lane；DEC-145 Presence/main semantic dedup；DEC-146 transitional sanitizer / hotfix；DEC-147 Presence cadence/context gating；DEC-148 Speakable Output Contract。

非目标：不是 full Product System completion；不做 local LLM；不做 provider/model swap；不做 multi-speaker implementation；不做 biometric speaker ID；不做 full AEC/noise suppression implementation；不做 memory policy implementation；不做 prosody provider fields；不做 group mode；不做 raw audio retention。

本 sprint 的唯一产品目标是让 Owner 可以在一个受控环境里诚实地说：JOI 的语音体验正在向 realtime conversation 靠近。它不是任意噪声房间、任意人群、任意设备下的人类级 full-duplex。

## 2. Compressed Goal

一周目标：在一周内，JOI 达到 controlled single-Owner demo，其中 Presence feedback 能快速出声，main semantic response 明显早于当前 full-final path 开始，TTS 不说 internal scaffold / prompt-like text，main response 不明显重复 Presence acknowledgement，Owner 能在最小受控场景中 interrupt main TTS，JOI 不明显 self-trigger，每个 real smoke 都有 fresh five-piece export evidence，Owner 可以诚实地说体验正在向实时交流靠近。

这不是 human-level full-duplex in arbitrary noisy rooms。它是 minimum credible demo gate：先证明单 Owner、耳机或稳定声学环境、canonical URL、fresh export、可听播放、无内部话术、无明显自触发、初步可打断。

一周内最关键的改变不是“系统拥有所有能力”，而是“体感延迟、发声安全、证据可信、最小 interrupt”四件事同时向前。

## 3. Why One Week Requires Critical Path Discipline

Doc 230 包含 acoustic frontend、speaker identification、multi-speaker policy、environmental events、privacy/memory、degraded mode、barge-in、early TTS、playback truth 等完整系统。试图在一周内实现这些全部内容是不现实的，而且会制造 route/model/provider/identity/privacy 的治理风险。

因此本 sprint 只优化 demo credibility 的关键路径：先证明 DEC-148 real E2E；再拿到真实 latency ledger；再授权并实现最小 first speakable chunk / early TTS；再证明 first segment 到浏览器更早；最后只做受控 Owner interrupt/cancel，不碰任意噪声、多说话人、群聊、biometric identity、完整环境声理解。

任何不直接提升 demo gate readiness 的工作都应 defer 到 Doc 230 backlog。这个 sprint 的敌人不是“功能少”，而是“范围过宽导致没有一个端到端体验稳定变好”。

## 4. Current Baseline

当前 baseline：DEC-148 implementation 已在 `c5534bb` landed；Doc 230 已在 `5a46e7c` landed。当前 voice chain 大体仍等待 full LLM `finalPayload` 之后才进入 TTS；Presence audible lane 已存在；Speakable Output Contract 已在代码中保护 TTS handoff，但还需要 real Owner Continuous E2E 证明。

当前主要缺口：first semantic audio still too late；barge-in/cancel 未 demo-hardened；browser playback startup 是否是瓶颈需要证据；full acoustic/multi-speaker capabilities 已在 Doc 230 规划，但不是本 sprint blocker。

上一个 DEC-148 E2E smoke 尝试因为没有 fresh Owner/browser export 与 Owner UX confirmation，被归类为 blocked；这说明 Day 1 必须先把环境、URL、auto-export、Owner 操作闭环跑通，不能跳到 early TTS。

## 5. One-Week Demo Gate Definition

| Gate item | Required behavior | Evidence needed | Pass | Fail |
| --- | --- | --- | --- | --- |
| Fresh canonical URL + auto-export | URL must come from `ownerContinuousUrl.mjs`; includes `ownerContinuousAutoExportV0=1` | generated URL + validator output + latest export pointer | fresh session id and latest pointer match | hand-written URL or stale latest pointer |
| Presence audible evidence | Presence audio starts quickly and does not block main TTS | playback/log/latency evidence + Owner note | audible Presence within expected window | silence, missing record, or Owner cannot confirm |
| DEC-148 no internal scaffold | Main TTS receives verified speakable text only | DEC-148 metadata or bounded playback text scan | no `我先接住` / prompt-like / provider/meta wording spoken | internal scaffold spoken |
| No obvious duplicate “我在/我听着” | Main reply does not mechanically repeat Presence acknowledgement | transcript/playback text + Owner note | no obvious adjacent duplicate | repeated acknowledgement remains obvious |
| First semantic audible chunk improvement | Semantic audio begins earlier than full-final path | latency ledger + segment/playback evidence | >=30% improvement or `<3500ms` after baseline; stretch `<2500ms` | no measurable improvement |
| Main TTS playback truth | Browser attempts/starts/ends correct audio | playback records / segment records | correct audio id played or stale-marked | server says OK but browser evidence missing |
| Minimal Owner interrupt/cancel | Owner can stop/fade correct main audio in controlled case | interrupt id, stale segment/playback record, Owner note | correct audio canceled/faded, no stale loop | wrong audio canceled or old audio plays |
| No obvious self-trigger | JOI does not answer itself during playback | no-self-trigger / playback state evidence | no self-trigger observed | self-trigger or feedback loop |
| Final git status | Repo remains untouched except allowed Walla | `git status --short` | clean except Walla | tracked dirty or unexpected untracked |
| Owner UX note | Subjective quality is recorded when UX judged | Owner explicit note | PASS_UX only with explicit Owner confirmation | server evidence used as UX PASS |

## 6. Day-by-Day Critical Path

Day 1 — `WP-JOI-VOICE-SPEAKABLE-OUTPUT-CONTRACT-E2E-SMOKE-01`。Goal：prove DEC-148 works in real Owner Continuous E2E。若失败，先 fix/rerun，不能继续 early TTS。成功条件：fresh five-piece export；TTS 不说 internal scaffold；Owner 可确认主 TTS 正常出声。

Day 2 — `WP-JOI-REALTIME-VOICE-LATENCY-BASELINE-V2-01`。Goal：capture real latency ledger from speech end to first semantic audio；不优化。需要 hard numbers：speech end -> ASR final，ASR final -> LLM first token，first speakable candidate，TTS first segment，browser playback start。

Day 3 — `WP-JOI-FIRST-SPEAKABLE-CHUNK-EARLY-TTS-DEC-01`。Goal：authorize first speakable chunk / early TTS。必须先检查 `DECISION_LOG.md` 的最新编号，预计 DEC-149；必须要求 DEC-148 E2E 通过；必须定义 unsafe partial、prefix consistency、rollback/cancel、segment evidence。

Day 4 — `WP-JOI-FIRST-SPEAKABLE-CHUNK-EARLY-TTS-IMPLEMENT-01`。Goal：minimal early TTS implementation。Avoid provider interface change if possible；no local LLM；no prosody；no broad rollback system。只把第一个 verified speakable chunk 更早送入 TTS。

Day 5 — `WP-JOI-TTS-FIRST-SEGMENT-STREAMING-EVIDENCE-01` and/or `WP-JOI-BROWSER-AUDIO-PREARM-PLAYBACK-READY-01`。Goal：prove first segment reaches browser earlier，并证明 browser playback startup 不是瓶颈，或做最小 pre-arm 修复。

Day 6 — `WP-JOI-FULL-DUPLEX-BARGE-IN-CANCEL-MINIMAL-DEMO-HARDENING-01`。Goal：minimal controlled Owner interrupt：stop/fade correct main audio；mark stale playback；do not self-trigger；不解决任意噪声、多说话人、完整 double-talk。

Day 7 — `WP-JOI-REALTIME-VOICE-ONE-WEEK-DEMO-GATE-E2E-01`。Goal：final Owner E2E demo gate with fresh export and Owner UX note。该日不再加功能，只做集成验证、证据扫描、Owner subjective note、pass/fail 分类。

## 7. Sprint Scope Cuts

本周不得构建：local LLM route；broad provider comparisons；new TTS provider；full speaker diarization；biometric speaker verification；group mode；non-Owner memory；full noise suppression/AEC implementation；environmental sound classifier；full privacy/memory policy implementation；prosody provider integration；large public debug console redesign；roadshow signal；raw audio retention。

这些范围会进入 Doc 230 backlog，而不是进入一周 demo gate。若某个 WP 发现必须触碰其中任何项，应 HARD STOP 并回到 Owner 决策，而不是“顺手”做。

本周允许的“窄 guard”：低置信度不标 PASS；未知 speaker 不写 memory；无 fresh export 不标 E2E PASS；无 Owner 听感确认不标 PASS_UX；无 DEC-148 proof 不启动 early TTS。

## 8. Workstream Rules

每个 WP 必须直接推进 one-week Demo Gate；不能提升 demo readiness 的项 defer。E2E smoke 需要 Owner environment；evidence-only WP 不改 source；implementation WP 停在 REVIEW READY / NO_COMMIT；landing 需要 Owner authorization；runtime endpoint calls 必须由具体 WP 明确授权；不得临时切 provider/model/route；不得触 Walla WEM。

执行规则：不得 `git pull` 作为 preflight；只做 HEAD/origin/main parity check。runtime smoke 只能启动 WP 明确授权的 runtime，只能停止本 WP 自己启动的 PID；若 8894 被未知进程占用则 HARD STOP。Owner audible/UX PASS 必须来自 Owner 明确听感确认。

## 9. Required Evidence Per Real Smoke

每个 real E2E smoke 必须包含：canonical URL generator；auto-export enabled；fresh session id；latest export pointer matching session；five-piece export；playback truth；latency ledger if relevant；forbidden payload scan；no raw audio/PCM/base64/blob；no raw prompt/memory/provider body；no Walla/secrets；final clean git status except Walla；Owner UX note if subjective audio quality is judged。

如果 runtime/server evidence 存在但五件套缺失，只能标 `PASS_SERVER_EVIDENCE_ONLY / EXPORT_EVIDENCE_MISSING`。如果 Owner 未明确确认听感，不得标 `PASS_AUDIBLE` 或 `PASS_UX`。

## 10. Success Criteria for One-Week Gate

Sprint 成功条件：DEC-148 E2E passes or is truthfully fixed and rerun；baseline latency ledger exists；early TTS first speakable chunk is implemented or at least REVIEW READY with evidence path；first semantic audio starts meaningfully earlier than current full-final path；browser playback startup is measured and improved or confirmed not bottleneck；minimal barge-in/cancel works in controlled Owner case；no obvious self-trigger；no internal scaffold spoken；final demo has export evidence。

“Meaningfully earlier”的初始定义：Day 2 前没有精确基线时，先使用 practical target：speech-end -> first semantic audio 比 current baseline 降低至少 30%，或如果 prior baseline 很差则达到 `<3500ms`。Stretch target：`<2500ms`。Future target：`<1500ms`。

成功不要求：arbitrary noisy room；multi-speaker mode；biometric speaker ID；full acoustic frontend；full memory policy；provider/model swap；prosody lane。

## 11. Failure Criteria

Sprint 应停止或重排，如果：DEC-148 E2E fails and cannot be fixed quickly；five-piece export breaks；runtime/provider route becomes unstable；early TTS speaks unsafe or unverified text；barge-in causes self-trigger or stale audio loops；Codex attempts route/model swap without authorization；dirty repo ownership is violated；Owner environment cannot support audio testing。

失败后默认不继续下一天。Owner 选择：fix regression、narrow scope、suspend due environment、或重新定义 demo gate。不能因为“已经排了日程”就跳过安全/证据门槛。

## 12. Risk Register

| Risk | Impact | Likelihood | Sprint mitigation | Longer-term Doc 230 owner |
| --- | --- | --- | --- | --- |
| early TTS unsafe partial output | Internal/prompt-like or contradicted speech becomes audible earlier | medium | DEC first; DEC-148 proof required; chunk verifier | First Speakable Chunk Contract |
| stale audio playback | Old segment plays after interrupt or new turn | medium | segment ids and stale reasons in Day 4/5 | TTS Segment + Turn State Contract |
| self-trigger | JOI answers its own TTS | medium | controlled headset/speaker mode; evidence scan | No-self-trigger Contract |
| false barge-in from noise | Owner demo breaks when room noise cancels TTS | medium | Day 6 only controlled Owner interrupt | Acoustic + Interrupt Contract |
| no export evidence | Cannot trust UX/latency claims | high | canonical URL + auto-export gate every smoke | Evidence / Export Contract |
| browser autoplay/media failures | Server OK but no audible UX | medium | pre-arm/playback readiness Day 5 | Playback Truth Contract |
| LLM stream chunk not semantically stable | Early chunk later contradicted | medium | prefix consistency rule; minimal chunk selection | First Speakable Chunk Contract |
| TTS first segment too slow | Early TTS does not change perception | medium | Day 2 baseline; Day 5 segment evidence | TTS Segment Contract |
| tunnel/provider instability | Runtime cannot complete E2E | low-medium | health-check only; no route/model changes | Device / Degraded Mode Contract |
| Owner environment unavailable | No UX PASS possible | medium | classify blocked; do not fake PASS | Evidence / Export + Owner UX rule |

## 13. Product System Backlog Deferred From Sprint

| Deferred Doc 230 item | Why not in one-week critical path | Minimal guard during sprint | Future WP required |
| --- | --- | --- | --- |
| Acoustic Frontend Contract | Full AEC/NS/VAD redesign is too large | controlled environment; no aggressive barge-in beyond Day 6 | Acoustic Frontend / Interrupt DEC |
| User Interrupt Classification Contract | Full classification requires fixtures | only controlled Owner interrupt | Interrupt Classification DEC |
| Target Speaker / Owner Speech Contract | Identity policy needs governance | single-Owner assumption only; no unknown memory | Target Speaker DEC |
| Multi-Speaker Presence Contract | Guest/group UX is not demo target | unknown speaker not supported | Multi-Speaker Policy DEC |
| Environmental Audio Event Contract | Event taxonomy is research-heavy | do not create turns from obvious non-speech if detected | Environmental Audio DEC |
| Voice Memory Eligibility Contract | Privacy boundary needs Owner decisions | no new memory policy work in sprint | Memory Eligibility / Privacy DEC |
| Privacy & Retention Contract | Full retention policy exceeds demo gate | no raw audio export/retention | Privacy & Retention DEC |
| Device Capability / Degraded Mode Contract | Browser/device matrix too broad | record permission/autoplay/export failures truthfully | Degraded Mode DEC |
| Prosody Hint Contract | Provider-facing prosody is premature | keep `deliveryIntent` bounded metadata only | Prosody Hint Research/DEC |

## 14. Daily Decision Gate

After each day/WP, Owner chooses exactly one: continue；fix regression；narrow scope；suspend due environment；proceed to next WP。No automatic progression from one day to next if previous pass criteria are not met。

Daily gate output 必须包含：baseline、WP status、evidence path、pass/fail/blocked classification、what was learned、next-day go/no-go。若当天为 REVIEW READY / NO_COMMIT，landing 需要单独 Owner authorization。

## 15. Codex Operating Mode During Sprint

Codex may：perform read-only inspection；create narrow implementation in authorized WP；run tests authorized by WP；run runtime only when WP explicitly authorizes；generate exact landing prompt after REVIEW READY。

Codex must not：broaden scope mid-WP；change provider routes/models；touch Walla WEM；use `git add .`；reset/stash/clean；force push；call `/recognize` or `/synthesize` outside authorized smoke；run unbounded long experiments；download models；treat server evidence as Owner UX pass。

本 sprint 的默认人格是“窄而稳”：先证明每一层可以被 Owner 听到、被 export 证明、被 git 状态约束，再向下一层推进。

## 16. Immediate Next WP

推荐立即执行：`WP-JOI-VOICE-SPEAKABLE-OUTPUT-CONTRACT-E2E-SMOKE-01`。

原因：DEC-148 implementation 是 latency/early TTS 的安全门。如果 speakable contract 没有在 real Owner Continuous E2E 中被证明，early TTS 可能把 unsafe text 更早说出来。Day 1 失败时，不启动 Day 2/3；应先修 canonical URL / auto-export / Owner environment / DEC-148 evidence path。

如果 Owner 环境暂时无法测试，替代动作不是做模型/route/early TTS，而是暂停 sprint 或先准备 Day 2 的非 UX 只读 latency evidence plan，仍不得标 UX PASS。

## 17. Output Summary

One-week target：single-Owner、controlled-environment、evidence-backed voice demo，让 JOI 明显更接近 realtime conversation。

Critical path：Day 1 DEC-148 E2E -> Day 2 latency baseline -> Day 3 early TTS DEC -> Day 4 minimal implementation -> Day 5 segment/playback evidence -> Day 6 controlled barge-in -> Day 7 final demo gate。

Deferred scope：Doc 230 的 acoustic frontend、multi-speaker、target speaker、privacy/memory、environment events、prosody、full degraded mode 进入 product-system backlog，不进入本周主线。

First WP：`WP-JOI-VOICE-SPEAKABLE-OUTPUT-CONTRACT-E2E-SMOKE-01`。

Final demo gate：fresh canonical URL、fresh five-piece export、Owner UX note、no internal scaffold、no obvious Presence duplication、first semantic audio meaningfully earlier、minimal interrupt works、no obvious self-trigger、final git clean except Walla。
