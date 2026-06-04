# 77_JOI_Voice_Runtime_Integration_Plan_zh

> 本文是 JOI Voice Runtime 接入的 plan-only checkpoint，配套 `DEC-079`。它把"让 8891 runtime 用已锁定的 CosyVoice canonical 音色说话"收敛为分阶段路线：先 B（预生成固定回放过渡）后 A（OPC 实时推理）。本文不改 `src/**`、不接 runtime、不起 OPC 服务；实施需 `DEC-079` 授权 + 各阶段独立 Owner kickoff。

> This document is the plan-only checkpoint for JOI Voice runtime integration, paired with `DEC-079`. It narrows "make the 8891 runtime speak with the locked CosyVoice canonical voice" into a phased route: Phase B (pre-generated canned-playback transition) first, then Phase A (realtime OPC inference). It changes no `src/**`, integrates no runtime, and starts no OPC service; implementation requires `DEC-079` authorization plus a per-phase Owner kickoff.

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/77_JOI_Voice_Runtime_Integration_Plan_zh.md` |
| 状态 / Status | Operational · Plan-only Memo · Non-frozen |
| WP | `WP-VOICE-RUNTIME-INTEGRATION-DEC-IMPLEMENT` |
| Applicable Base | `3722a2e` (`docs(voice): lock Route B canonical JOI voice v1`) |
| 日期 / Date | 2026-06-02 (UTC+8) |
| 执行端 / Execution side | Win11 / Cursor / Opus → HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only · Plan-only · paired with DEC-079 · NOT runtime authorization (实施需 DEC-079 + per-phase kickoff) |
| Frozen impact | none（本文）；实施阶段触 runtime contract，故需 DEC-079 |

## 0. 一句话定义 / One-line Definition

把 Route B 锁定的 CosyVoice canonical 音色（Doc 记录 `2026-06-02_..._routeb-canonical-locked.md`）分阶段接入 8891 runtime TTS：先用预生成固定语料回放打通"音频从 OPC 到客户端并播放"链路（Phase B），再换成 OPC 实时推理（Phase A）。

Phase-integrate the Route-B-locked CosyVoice canonical voice into the 8891 runtime TTS: first prove the "audio from OPC to client and playback" path with pre-generated canned utterances (Phase B), then switch to realtime OPC inference (Phase A).

## 2. 当前状态 / Current State（审计已确认）

运行时 TTS 默认是 `mockTtsProvider`（文本切块、无音频）；`openRouterTtsProbeProvider` 是探针（写 MP3 到磁盘，WS 仍发文本）。WebSocket 契约 `tts_chunk` 发**文本**而非二进制音频。已有 GAP-04 audio route（`src/websocket/audioRoute.ts` + `artifacts/tts-audio` 静态服务）用于 debug 播放，可复用。canonical 音色推理在 OPC（4×4090），8891 runtime 在 HIMO（无 GPU）。

Runtime TTS defaults to `mockTtsProvider` (text chunks, no audio); `openRouterTtsProbeProvider` is a probe (writes MP3 to disk, WS still emits text). The WebSocket `tts_chunk` contract emits text, not binary audio. A GAP-04 audio route (`src/websocket/audioRoute.ts` + `artifacts/tts-audio` static serve) exists for debug playback and can be reused. Canonical-voice inference runs on the OPC (4×4090); the 8891 runtime runs on HIMO (no GPU).

## 3. 范围 / Scope

授权框架 + 分阶段路线 + 红线。本文是 plan + 配套 DEC-079 的依据；不实施任何阶段。

Authorization framework + phased route + redlines. This document is the basis for the plan plus the paired DEC-079; it implements no phase.

## 4. 非目标 / Non-goals

不改 `src/**` / 不起 OPC 服务 / 不接 runtime / 不动 WebSocket upgrade / 不录真人 / 不微调 / 不新增 npm 依赖 / 不预授权任何实施阶段（各阶段需独立 kickoff）。

No `src/**` change / no OPC service start / no runtime integration / no WebSocket upgrade change / no real recording / no fine-tune / no npm dependency / no pre-authorization of any implementation phase (each phase needs its own kickoff).

## 5. 架构 / Architecture（选定：先 B 后 A）

| 维度 / Dimension | 值 / Value |
| --- | --- |
| 音色配方 / Voice recipe | CosyVoice3 zero-shot + 设计合成种子 `joi_canonical_ref_v1.wav` + `You are a helpful assistant.<|endofprompt|>` 前缀（per Route B lock record） |
| Phase B（过渡 / transition） | 中文：用已生成的 Doc 72 固定语料（OPC 产出的 WAV）经 GAP-04 audio route 在客户端回放，验证"音频链路 + 播放"，零 GPU runtime 依赖、零实时压力。<br>English: play the pre-generated Doc 72 canned WAVs (produced on OPC) to the client via the GAP-04 audio route, proving the "audio path + playback" with zero GPU runtime dependency and zero realtime pressure. |
| Phase A（实时 / realtime） | 中文：OPC 起常驻预热的 CosyVoice3 HTTP 推理服务（dev-gated、localhost/HIMO-only、非 Docker、micromamba）；HIMO 新 `CosyVoiceTtsProvider` 实现既有 `StreamingTTSProvider` 接口、经 SSH 隧道/HTTP 调 OPC 取音频、经 audio route 播放；flag default-off；OPC 不可达时优雅降级回 mock。<br>English: OPC runs a warm, resident CosyVoice3 HTTP inference service (dev-gated, localhost/HIMO-only, non-Docker, micromamba); HIMO adds a `CosyVoiceTtsProvider` implementing the existing `StreamingTTSProvider` interface, calls the OPC over an SSH tunnel/HTTP for audio, plays via the audio route; flag default-off; graceful fallback to mock when OPC is unreachable. |
| 音频传输 / Audio transport | 复用/扩展 GAP-04 audio route（写音频文件 + `artifacts/tts-audio` 静态服务）；先 debug.html 验证；**不**新增客户端可见 endpoint（如需新增需 DEC-079 扩写）。<br>English: reuse/extend the GAP-04 audio route; verify in debug.html first; add NO new client-facing endpoint (if needed, requires a DEC-079 extension). |

## 6. 红线 / Redlines（实施阶段必锁，详见 DEC-079 R-V1..R-V12）

实施时：feature flag default-off；OPC 推理服务 dev-gated + localhost/HIMO-only + 非 Docker；模型权重/音频/binary 不入 Git；不录真人/不采真实用户语音；OPC 不可达优雅降级 mock；接 duplex 前先评估实时预算（sync clock）；不改 `ServerMessage`/`ClientMessage`/Unity-facing/`RoadshowSignal` 契约（音频路径除外且需 DEC 明确）；不触 OPC container（用 micromamba 服务非 docker）；不新增 npm 依赖（Node 自带 fetch）；canonical 音色保持可调（换种子/Route A/微调）。

At implementation: feature flag default-off; OPC inference service dev-gated + localhost/HIMO-only + non-Docker; model weights/audio/binary not in Git; no real recording / no real user voice capture; graceful mock fallback when OPC unreachable; evaluate the realtime budget (sync clock) before duplex wiring; no change to `ServerMessage`/`ClientMessage`/Unity-facing/`RoadshowSignal` contracts (except the audio path, and only as DEC-explicit); no OPC container touch (micromamba service, not docker); no npm dependency (Node built-in fetch); the canonical voice stays adjustable (swap seed / Route A / fine-tune).

当前 WP 已触碰的表面：仅本 plan 文档 + DEC-079 + governance bookkeeping。无 `src/**`、无 OPC 服务、无 runtime。

Surfaces touched by the current WP: only this plan document + DEC-079 + governance bookkeeping. No `src/**`, no OPC service, no runtime.

## 7. Decision Class 与 DEC Assessment

本文 docs-only Plan-only Memo，配套 `DEC-079`（授权框架，不解锁代码）。实施跨多条边界（首次 runtime 依赖外部 GPU 推理 / 首次真实音频进 pipeline / 音频传输契约 / provider factory 接线 / OPC 作 runtime 依赖触 red line #7 精神），故必须 DEC-079；各实施阶段（P1 OPC 服务 / P2 provider / P3 音频传输 / P4 duplex 接入）各自需独立 Owner kickoff。

This is a docs-only Plan-only Memo paired with `DEC-079` (authorization framework, unlocks no code). Implementation crosses multiple boundaries (first runtime dependency on external GPU inference / first real audio in the pipeline / audio transport contract / provider factory wiring / OPC as a runtime dependency touching the spirit of red line #7), so DEC-079 is required; each implementation phase (P1 OPC service / P2 provider / P3 audio transport / P4 duplex wiring) requires its own Owner kickoff.

## 8. 验证 / Validation（实施阶段，与风险成比例）

Phase B：debug.html 能播放固定语料；`npm run build` + `npm run test:unit` 零回归；gate verify 四 PASS。Phase A：OPC 服务只读探针健康；provider flag-off 时 mock 行为字节等价；flag-on smoke 产出真实音频；OPC 不可达降级验证；duplex 实时预算实测。每阶段归档 MTRS evidence。

Phase B: debug.html can play the canned utterances; `npm run build` + `npm run test:unit` zero regression; gate verify four PASS. Phase A: OPC service read-only health probe; provider mock behavior byte-equivalent when flag-off; flag-on smoke produces real audio; OPC-unreachable degradation verified; duplex realtime budget measured. Each phase archives MTRS evidence.

## 9. 风险与开放问题 / Risks and Open Questions

OPC 成 runtime 依赖（可用性/延迟耦合，需降级策略）；CV3 加载 ~10s 必须常驻预热；跨主机往返延迟对 duplex co-presence 预算的影响未知（P4 实测决定是否实时或先非实时回放）；音频传输是否需超出 GAP-04 route 的新机制（若需则 DEC-079 扩写）。

OPC becomes a runtime dependency (availability/latency coupling, needs a degradation strategy); CV3's ~10s load requires a warm resident service; the cross-host round-trip latency impact on the duplex co-presence budget is unknown (P4 measurement decides realtime vs non-realtime playback first); whether audio transport needs a mechanism beyond the GAP-04 route (if so, a DEC-079 extension).

## 10. 后续 WP / Follow-up WPs

- `DEC-079`（本 WP 落地）授权框架。
- `WP-VOICE-RT-P-B-CANNED-PLAYBACK-IMPLEMENT`（Phase B 过渡，需 kickoff）。
- `WP-VOICE-RT-P-A1-OPC-INFERENCE-SERVICE-IMPLEMENT`（Phase A 步 1，需 kickoff）。
- `WP-VOICE-RT-P-A2-COSYVOICE-TTS-PROVIDER-IMPLEMENT`（Phase A 步 2，需 kickoff）。
- `WP-VOICE-RT-P-A3-AUDIO-TRANSPORT-IMPLEMENT` / `WP-VOICE-RT-P-A4-DUPLEX-WIRING`（需 kickoff）。

## 11. 完成标准 / Acceptance Criteria

本 plan WP：Doc 77 落地 + DEC-079 落地 + `DOC_MANIFEST` / `WORKING_ON` / `CHANGELOG` 更新 + 架构（先 B 后 A）与红线明确。实施阶段完成标准见各阶段 kickoff。

This plan WP: Doc 77 lands + DEC-079 lands + `DOC_MANIFEST` / `WORKING_ON` / `CHANGELOG` updated + architecture (B-first then A) and redlines explicit. Implementation-phase acceptance is defined per phase kickoff.

## 12. 非声明 / Non-claims

本文不解锁代码；不接 runtime；不起 OPC 服务；不录真人；不新增依赖；不改 frozen path；不预授权任何实施阶段（DEC-079 + per-phase kickoff 双门）；canonical 音色非最终身份、可调；不触 Walla WEM；不直接编辑 Google Drive mirror。

This document unlocks no code; integrates no runtime; starts no OPC service; records no real human; adds no dependency; changes no frozen path; pre-authorizes no implementation phase (DEC-079 + per-phase kickoff double gate); the canonical voice is not a final identity and is adjustable; does not touch the Walla WEM untracked report; does not directly edit the Google Drive mirror.

## 13. 交叉引用 / Cross-references

- `DECISION_LOG.md` `DEC-079`（本 plan 的授权框架）。
- `Docs/Manual_Test_Records/2026-06-02_wp-voice-identity-canonical-01_routeb-canonical-locked.md`（锁定的 canonical 音色配方）。
- `Docs/76_JOI_Voice_Canonical_Reference_Source_Decision_Plan_zh.md`（来源决策）。
- `Docs/70_JOI_Voice_Identity_Governance_zh.md`（音色身份治理）。
- `DEC-078`（dev-only endpoint 授权 + redline 编号 pattern 参照）/ `DEC-063`（Roadshow ingest no-disk-write + GAP-04 audio route 上下文）。
- `Docs/CURRENT_CONTEXT.md` §3（12 红线）。

## 14. 版本策略 / Versioning

non-frozen plan-only memo。各实施阶段结果以独立 MTRS evidence + 必要时 DEC-079 扩写落地，不回写本 plan。

Non-frozen plan-only memo. Each implementation-phase result lands via separate MTRS evidence and, if needed, a DEC-079 extension, not written back into this plan.

文档结束 / End of document.

## Round 2 Strict Bilingual Restatement / 第二轮严格双语重述 (2026-06-04)

### Problem / 问题

本节修复 `voice runtime integration plan` 文档在 Doc71 onward 双语审计中暴露的格式风险：原文可能存在英文主体、中文主体、标题双语但正文未成对、或历史 addendum 覆盖不够严格的问题。本节不删除原文、不改写历史执行结果、不改变任何已经落地的技术结论。

This section repairs the format risk found during the Doc71-onward bilingual audit for `voice runtime integration plan`: the original body may be English-primary, Chinese-primary, heading-only bilingual, or insufficiently covered by an earlier addendum. This section deletes no original text, rewrites no historical execution result, and changes no landed technical conclusion.

### Options or Plan Boundary / 选项或计划边界

本轮可选路径包括：整篇重写、只标记 drift 不修、或追加严格中英成对的规范重述。为保护历史可追溯性并避免改变决策，本轮选择追加规范重述；原始正文继续作为历史记录存在，本节作为当前可审计的双语解释层。

The available repair paths were a full rewrite, marking drift without repair, or appending a strict paired Chinese/English restatement. To preserve historical traceability and avoid changing decisions, this round chooses the appended restatement; the original body remains as history, and this section becomes the current auditable bilingual explanation layer.

### Decision or Stable Conclusion / 决策或稳定结论

本文的稳定含义是：voice runtime integration 必须分阶段进入 provider、artifact transport、streaming contract、client surface 与 safety gates，不能一次性跳到 runtime playback。

The stable meaning of this document is that voice runtime integration must move through provider, artifact transport, streaming contract, client surface, and safety gates in stages; it cannot jump directly to runtime playback.

### Redlines / 红线

本次格式修复不授权 `src/**`、`public/**`、`tests/**`、provider interface、WebSocket schema、endpoint、Unity、runtime playback、OPC execution、inference、audio generation、audio read、model download、new npm dependency、Walla WEM 或 Google Drive mirror 改动。

This format repair authorizes no change to `src/**`, `public/**`, `tests/**`, provider interfaces, WebSocket schema, endpoints, Unity, runtime playback, OPC execution, inference, audio generation, audio reads, model downloads, new npm dependencies, Walla WEM, or Google Drive mirrors.

### Acceptance Criteria / 验收标准

验收标准是：本文拥有可检索的严格双语正文覆盖；原始技术含义保持不变；任何未来 worker 都能通过本节识别本文的稳定边界、红线与后续 gate；本节不得被解读为新的 DEC 或 implementation approval。

The acceptance criteria are that this document has searchable strict bilingual body coverage, the original technical meaning remains unchanged, future workers can identify the stable boundary, redlines, and follow-up gates through this section, and this section must not be interpreted as a new DEC or implementation approval.

### Follow-up WPs / 后续工作包

后续任何 provider interface、WebSocket、endpoint、Unity 或 playback 改动都需要独立授权和验证。

Any later provider-interface, WebSocket, endpoint, Unity, or playback change requires separate authorization and validation.
