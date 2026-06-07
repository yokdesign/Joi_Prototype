# Doc 147 — JOI 语音 Micro-Response 受控 dev-only 可听契约 smoke DEC / JOI Voice Micro-Response Controlled Dev-Only Audible-Contract Smoke DEC

本文件镜像 `DECISION_LOG.md` 中的 **DEC-120**,对应工作包 `WP-VOICE-MICRO-RESPONSE-RUNTIME-AUDIBLE-SMOKE-DEC-AND-CONTROLLED-IMPLEMENT`(stage `STAGE-VOICE-S4-TO-S7-...` 的 Stage 5)。
This document mirrors **DEC-120** in `DECISION_LOG.md`, for the work package `WP-VOICE-MICRO-RESPONSE-RUNTIME-AUDIBLE-SMOKE-DEC-AND-CONTROLLED-IMPLEMENT` (Stage 5 of `STAGE-VOICE-S4-TO-S7-...`).

本 WP 为 **受控 / dev-only / 非生产 / smoke-only**:契约代码未改,真实已复审资产人耳 audition 推迟。
This WP is **controlled / dev-only / non-production / smoke-only**: the contract code is unchanged and the human-ear audition of real reviewed assets is deferred.

Baseline: `88a6dee`
Roadmap: `Docs/138`（S7 / Stage 5）
Execution side: Opus -> HIMO-KL-JOI
Date: 2026-06-07（UTC+8）

## 背景 / Background

Stages 1–4 已完成:DEC-116 inert 调度 helper(89cea48)、DEC-117 S5 self-audio/AEC 就绪(68a2952)、DEC-118 ASR 非阻塞 flushFinal(ce67956)、DEC-119 client-visible 音频契约(88a6dee)。本 WP = 受控 micro-response 可听 smoke。
Stages 1–4 are complete (DEC-116 / DEC-117 / DEC-118 / DEC-119). This WP is the controlled micro-response audible smoke.

## 资产现状裁定 / Asset reality

真实**已复审** Batch 01 micro-response 资产在 OPC(`/data/joi-voice-lab/**`);本 stage **未授权** OPC / `/data/joi-voice-lab`;DEC-111 称覆盖仍不足;`artifacts/` 已 gitignore。故本 WP 用本地 **smoke-safe 参考资产**(`artifacts/tts-audio/canned/joi_V1-002.wav`,合法 RIFF/WAVE)做**机制级** smoke,标 **smoke-only**,**不**做真实已复审资产的人耳 audition。
The real **reviewed** Batch 01 assets live on OPC; this stage does not authorize OPC / `/data/joi-voice-lab`; DEC-111 says coverage is insufficient; `artifacts/` is gitignored. So this WP uses a local **smoke-safe reference asset** for a **mechanism-level** smoke, labeled **smoke-only**, and does **not** audition real reviewed assets by ear.

## 问题 / Problem

如何在**不**触 OPC、**不**入 Git 二进制、**不**声明覆盖充分、**不**开 runtime playback 的前提下,推进 micro-response 可听线?真正人耳可听需真实已复审资产(在 OPC)+ 人耳 listener(Owner),二者本 stage 均不可得。
How can the micro-response audible line advance **without** touching OPC, committing Git binaries, claiming sufficient coverage, or enabling runtime playback? Genuine human audibility needs real reviewed assets (on OPC) + a human listener (Owner), neither available in this stage.

## 选项 / Options

- **Option A**:docs-only DEC + 用本地 smoke-safe 参考资产做受控机制 smoke(证明 DEC-119 契约服务/守卫),标 smoke-only,真实资产人耳 audition 推迟。**采纳**。
  Option A: a docs-only DEC plus a controlled mechanism smoke with a local smoke-safe reference asset (proving the DEC-119 serving/guards), labeled smoke-only, deferring the real-asset human audition. **Accepted.**
- **Option B**:现在做真实已复审资产人耳 audition。**拒绝**——资产在 OPC(未授权)、需 Owner listener、DEC-111 覆盖不足。
  Option B: do the real-reviewed-asset human audition now. **Rejected** — assets on OPC (not authorized), needs an Owner listener, DEC-111 coverage insufficient.
- **Option C**:完全跳过 smoke,纯 HARD STOP。**拒绝**——安全机制 smoke 可得且有信息量(证明契约 wired/gated/sanitized),不必空手停。
  Option C: skip the smoke entirely (pure HARD STOP). **Rejected** — a safe mechanism smoke is achievable and informative (proves the contract is wired/gated/sanitized); no need to stop empty-handed.

## 决策 / Decision

执行受控 dev-only 机制 smoke,证明 DEC-119 client-visible 音频契约(既有 `handleAudioRequest` / `/audio/tts-audio/...` + Debug Console `<audio controls>`)能正确**服务** smoke-safe 资产并**拒绝**不安全路径,而不触发 runtime playback / autoplay / OPC/TTS / 真实资产 / 覆盖声明。真正人耳可听 audition 推迟为独立 Owner-kickoff WP。
Run a controlled dev-only mechanism smoke proving the DEC-119 contract correctly serves a smoke-safe asset and rejects unsafe paths, without runtime playback / autoplay / OPC/TTS / real assets / coverage claims. The genuine human-audible audition is deferred to a separate Owner-kickoff WP.

## 受控 smoke 结果 / Controlled smoke result

临时 localhost harness(ephemeral 端口、跑完即删、不入 Git;契约代码未改):
Temporary localhost harness (ephemeral port, deleted after the run, not committed; contract code unchanged):

| 检查 / Check | 结果 / Result |
| --- | --- |
| `GET /audio/tts-audio/canned/joi_V1-002.wav` | **200**, `audio/wav`, `content-length 36558`, body 36558B（与文件一致），合法 RIFF/WAVE |
| `HEAD` 同资源 / same | **200**, `content-length 36558`, 空 body / empty body |
| path-traversal `canned/..%2f..%2f..%2fetc%2fpasswd` | **400 阻断 / blocked** |
| 非音频扩展 / non-audio `canned/secret.txt` | **400 阻断 / blocked** |
| 不存在资源 / missing `canned/does_not_exist.wav` | **404**（无泄漏 / no leak） |
| 既有定向单测 / existing targeted tests | **66/66**（`audioRoute` + `microResponseDevOnlyManualPlaybackAdapter` + manual-review observer + descriptor source） |

## 证明的边界 / What is proven（Stage 5 必证项）

default-off（双 gate `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED` + `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED`,字面 `"true"` 才开）、dev-only、gate-controlled、无 autoplay(route 只回字节,`<audio controls>` 需手动点击)、无 roadshow default、无 Unity、无生产 runtime playback、无覆盖声明、无 OPC/TTS 调用、无 `/data/joi-voice-lab`、无 Git 二进制(`artifacts/` gitignore)、无 raw 路径暴露(净化 session/filename + 路径逃逸防护)、self-trigger-safe(静态资产手动服务、无 live mic 环路,符合 DEC-117 AEC-free 安全包络)。
default-off (dual gate, literal `"true"`), dev-only, gate-controlled, no autoplay (route returns bytes only; `<audio controls>` needs a manual click), no roadshow default, no Unity, no production runtime playback, no coverage claim, no OPC/TTS call, no `/data/joi-voice-lab`, no Git binary, no raw path exposed, self-trigger-safe (static asset served manually, no live mic loop — within the DEC-117 AEC-free safe envelope).

## 状态 / Status

**PARTIAL** —— 机制级 audible-contract smoke **COMPLETED**;真实已复审资产人耳 audition **DEFERRED**(blocker)。
**PARTIAL** — the mechanism-level audible-contract smoke is **COMPLETED**; the human-ear audition of real reviewed assets is **DEFERRED** (blocker).

## Blocker

真正可听 = (1) 真实已复审 micro-response 资产(在 OPC,本 stage 未授权拉取/staging)+ (2) 人耳 listener(Owner via 隧道)。二者均需 Owner-kickoff + OPC/runtime-smoke 授权,超出本 stage 全局红线。
Genuine audibility needs (1) the real reviewed assets (on OPC; not authorized here) + (2) a human listener (Owner via tunnel). Both need Owner kickoff + OPC/runtime-smoke authorization, beyond this stage's redlines.

## 红线 / Redlines

不改 `src/**`/`tests/**`/`public/**`(契约代码未动);不改 WS schema/`ServerMessage`/`ClientMessage`/`tts_chunk`;不开 runtime playback / autoplay / 生产默认;不接 Unity;不调 OPC/TTS;不触 `/data/joi-voice-lab`;不向 Git 提交音频/二进制;不暴露 raw 路径;不声明覆盖充分(DEC-111);不把 canned 参考资产当真实 micro-response 验收;不发 roadshow 信号;不重启 HIMO 8891。
No `src/**`/`tests/**`/`public/**` change; no WS schema change; no runtime playback / autoplay / production default; no Unity; no OPC/TTS; no `/data/joi-voice-lab`; no audio/binary committed; no raw path exposed; no sufficient-coverage claim (DEC-111); the canned reference asset is not real micro-response acceptance; no roadshow signal; no HIMO 8891 restart.

## 非声明 / Non-claims

不改 DEC-079/080/105/108/111/116/117/119 任一边界;机制 smoke ≠ 产品就绪 ≠ runtime 可听 ≠ 覆盖充分;canned 参考资产仅证服务/守卫机制,非任何 micro-response 文本/音色验收。
It changes no DEC-079/080/105/108/111/116/117/119 boundary; the mechanism smoke ≠ product readiness ≠ runtime audibility ≠ sufficient coverage; the canned reference asset only proves the serving/guard mechanism.

## 后续门 / Follow-up gates

`WP-VOICE-MICRO-RESPONSE-REAL-ASSET-AUDIBLE-AUDITION`(Owner kickoff;需 OPC 授权的 binary-free staging 进 `artifacts/tts-audio/micro_response_dev/` + 隧道人耳 audition;仍 dev-only/双 gate/手动/无 autoplay/标 smoke-only,直到覆盖门满足或 DEC 显式 defer)。产品 runtime 可听播放仍由 reserved `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED` + 未来 runtime-playback DEC 治理。
`WP-VOICE-MICRO-RESPONSE-REAL-ASSET-AUDIBLE-AUDITION` (Owner kickoff; needs OPC-authorized binary-free staging + a tunnel human-ear audition; still dev-only/dual-gate/manual/no-autoplay/smoke-only until coverage gates are met or a DEC defers). Product runtime audible playback remains governed by the reserved gate + a future runtime-playback DEC.

## Acceptance Criteria / 验收标准

DEC-120 + 本文档落地于 baseline `88a6dee`;受控机制 smoke 结果、证明的边界、PARTIAL 状态、blocker、deferred follow-up 均写清且明确 smoke-only;红线与 DEC-105/111/117/119 一致;`docs:check-bilingual` 与 `after:verify` 全绿(docs-only,契约代码未改)。
DEC-120 and this document land on baseline `88a6dee`; the controlled mechanism-smoke result, the proven boundaries, the PARTIAL status, the blocker, and the deferred follow-up are written clearly and explicitly smoke-only; redlines consistent with DEC-105/111/117/119; `docs:check-bilingual` and `after:verify` fully green (docs-only, contract code unchanged).

## 参考 / References

- `DECISION_LOG.md` DEC-120、DEC-119(Doc 146)、DEC-117(Doc 144)、DEC-111、DEC-108、DEC-105(Doc 118)、DEC-079/080
- `src/websocket/audioRoute.ts`(`handleAudioRequest` / `/audio/tts-audio/`,非冻结)、`public/debug.html`、`public/debug-console-micro-response-manual-review-observer.js`
- `src/voice/microResponseDevOnlyManualPlaybackAdapter.ts`、`src/voice/microResponseManualReviewDescriptorSource.ts`（双 gate）
- `artifacts/tts-audio/canned/joi_V1-002.wav`（smoke-safe 参考资产,gitignored）
- `tests/websocket/audioRoute.test.ts`、`tests/voice/microResponseDevOnlyManualPlaybackAdapter.test.ts`、`tests/ui/debugConsoleMicroResponseManualReviewObserver.test.ts`、`tests/voice/microResponseManualReviewDescriptorSource.test.ts`
