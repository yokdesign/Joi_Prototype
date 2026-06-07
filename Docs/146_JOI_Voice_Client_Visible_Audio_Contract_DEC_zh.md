# Doc 146 — JOI 语音 Client-Visible 音频契约边界 DEC / JOI Voice Client-Visible Audio Contract DEC

本文件镜像 `DECISION_LOG.md` 中的 **DEC-119**,对应工作包 `WP-VOICE-CLIENT-VISIBLE-AUDIO-CONTRACT-DEC`。
This document mirrors **DEC-119** in `DECISION_LOG.md`, for the work package `WP-VOICE-CLIENT-VISIBLE-AUDIO-CONTRACT-DEC`.

本 DEC 为 **DEC-first / docs-only**:裁定音频如何对 browser/Debug Console/未来 Unity 可见而**不破坏现有契约**,**不实现任何契约代码**,不改 `src/**` / `tests/**` / `public/**`,不动 OPC/TTS。
This DEC is **DEC-first / docs-only**: it adjudicates how audio can become client-visible without breaking existing contracts, **implements no contract code**, touches no `src/**` / `tests/**` / `public/**`, and touches no OPC/TTS.

Baseline: `ce67956`
Roadmap: `Docs/138`（S6 / Stage 4）
Execution side: Opus -> HIMO-KL-JOI（docs-only）
Date: 2026-06-07（UTC+8）

## 背景 / Background

Stage 5(S7)micro-response 受控可听 smoke 需让音频到达客户端。本 DEC 裁定**如何在不破坏契约下做到**,并明确"安全非破坏路径是否已存在"。建立在 DEC-079(真实 TTS + GAP-04 route)、DEC-080/Doc 82(artifact route 为唯一 client-visible Main Voice 传输、`tts_chunk` text-first、WS 音频块留未来 DEC)、DEC-105/Doc 118(micro-response 播放 Option B:dev-only/手动/仅资产复审、双 gate)、DEC-108(manual-review observer 渲染 `<audio>`)之上。
Stage 5 (S7) needs audio to reach the client. This DEC adjudicates **how, without breaking contracts**, and decides whether a safe non-breaking path already exists. It builds on DEC-079, DEC-080/Doc 82, DEC-105/Doc 118, and DEC-108.

## 问题 / Problem

`ServerMessage`/`ClientMessage`/`tts_chunk` 在 `src/types.ts` = **PERMANENT_FROZEN**(永不可 allowlist):不可加 WS 音频变体、不可把 `tts_chunk`(`{turnId,text,isFinal,playbackState}` 纯文本)改成携带音频;WS 仅 JSON 文本帧。需一条不碰冻结 schema、default-off、dev-only、roadshow-safe 的 client-visible 音频路径。
`ServerMessage`/`ClientMessage`/`tts_chunk` are in `src/types.ts` = **PERMANENT_FROZEN**: no WS audio variant may be added, `tts_chunk` (text-only) may not carry audio, and WS sends JSON text only. A client-visible audio path is needed that touches no frozen schema and stays default-off, dev-only, roadshow-safe.

## 关键事实 / Key facts

| 表面 / Surface | 携带音频字节? | 冻结? | 现状 |
| --- | --- | --- | --- |
| WS `tts_chunk` | 否（text + playbackState） | 是（`src/types.ts` 永久） | 文本流标记 |
| WS `turn_finished` / `debug_snapshot` | 否（text transcript / SessionRecord） | 是（永久） | turn 完成 / 快照 |
| HTTP `GET/HEAD /audio/tts-audio/<sessionId>/<filename>` | **是**（.wav/.mp3/.opus 文件字节） | route 代码非冻结；语义由 DEC-079/080 锁 | **唯一** client-audible 字节传输 |
| Debug Console `<audio controls preload=none>` | 播放 HTTP artifact URL | `public/**` 非冻结 | `turn_finished` 后 HEAD 探测；**无 autoplay** |
| micro-response dev `/audio/tts-audio/micro_response_dev/<registry_id>.wav` | 是（仅在双 gate 开时可见） | route 非冻结；DEC-105/108 治理 | controls-only，拒 raw path/base64/`data:` |

双 gate(default off,字面 `"true"`):`JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED` + `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED`;reserved `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED` 留未来 runtime 播放 DEC。
Dual gate (default off, literal `"true"`): `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED` + `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED`; the reserved `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED` is for a future runtime-playback DEC.

## 选项 / Options

- **Option A**：docs-only DEC,契约 = **复用已存在** HTTP artifact route + Debug Console `<audio>`(无 autoplay),双 gate 下;不改 WS schema、不加新 endpoint、不改 public(本 WP);授权 Stage 5 在此既有路径用 smoke-safe 资产受控可听。**采纳**。
  Option A: docs-only DEC; the contract = **reuse the existing** HTTP artifact route + Debug Console `<audio>` (no autoplay) under the dual gate; no WS schema change, no new endpoint, no public change (this WP); authorizes Stage 5 to do a controlled audible smoke on this path with smoke-safe assets. **Accepted.**
- **Option B**：binary `tts_chunk` / 新 WS 音频消息。**拒绝**——`src/types.ts` 永久冻结;DEC-080 已推迟 WS 音频块。
  Option B: binary `tts_chunk` / new WS audio message. **Rejected** — `src/types.ts` permanently frozen; DEC-080 already deferred WS audio chunks.
- **Option C**：新专用音频 endpoint。**拒绝(暂)**——既有 `/audio/tts-audio/` 已覆盖(DEC-079 R-V7)。
  Option C: a new dedicated audio endpoint. **Rejected (for now)** — the existing route already covers it (DEC-079 R-V7).
- **Option D**：现在实现契约代码。**拒绝**——DEC-first;安全非破坏路径已存在,Stage 5 可无新代码复用。
  Option D: implement contract code now. **Rejected** — DEC-first; a safe non-breaking path already exists, so Stage 5 can reuse it without new code.

## 决策 / Decision（采纳 Option A，docs-only）

- **传输 / Transport**：既有 HTTP artifact route `/audio/tts-audio/...` 即契约。无 binary WS、无 schema 变更。
  The existing HTTP artifact route IS the contract. No binary WS, no schema change.
- **可见 payload / Client-visible payload**：仅 `/audio/tts-audio/...` 下净化 URL(`<sessionId>/<turnId>` 或 `micro_response_dev/<registry_id>`),GET/HEAD 提供字节,渲染 `<audio controls preload=none>`(无 autoplay)。禁 raw 路径、base64/`data:audio`、WS 音频字节、registry 内部。
  Client-visible: ONLY a sanitized URL under `/audio/tts-audio/...`, served on GET/HEAD, rendered as `<audio controls preload=none>` (no autoplay). Forbidden: raw paths, base64/`data:audio`, WS audio bytes, registry internals.
- **server-internal**:raw fs 路径、`audioRootDir`、OPC endpoint、`/data/joi-voice-lab`、registry JSON 内部、`rawAudio`/`rawTranscript`。
  Server-internal: raw fs paths, `audioRootDir`, OPC endpoints, `/data/joi-voice-lab`, registry internals, `rawAudio`/`rawTranscript`.
- **WS schema**:不变(永久冻结);`tts_chunk` text-first;不改 `Client/ServerMessage`。
  WS schema unchanged (permanent); `tts_chunk` text-first; no `Client/ServerMessage` change.
- **public/**:契约本身无需改动(Debug Console 已有 Main Voice `<audio>` widget + DEC-108 observer)。
  public/**: the contract needs no change (the Debug Console already has the Main Voice `<audio>` widget + the DEC-108 observer).
- **dev-only vs 产品 runtime 播放 / dev-only vs product runtime playback**:dev-only = 手动点击、双 gate default-off、smoke-safe/已复审资产、无 autoplay、无 self-trigger、单会话;产品 runtime 播放(自主触发可听)仍禁,由 reserved gate + 未来 runtime-playback DEC + S5 AEC(DEC-117) + coverage(DEC-111) 治理。
  Dev-only = manual click, dual-gate default-off, smoke-safe/reviewed assets, no autoplay, no self-trigger, single session; product runtime playback (autonomous audible) stays forbidden, governed by the reserved gate + a future runtime-playback DEC + S5 AEC (DEC-117) + coverage (DEC-111).
- **roadshow 安全**:roadshow 仍 metadata-only、panel default-off;本契约不启用任何 roadshow 音频。
  Roadshow safe: roadshow stays metadata-only, panel default-off; this contract enables no roadshow audio.
- **Stage 5 所需 gate**:(1) 双 gate `"true"`;(2) dev-only;(3) 手动点击、无 autoplay;(4) 仅 smoke-safe/已复审资产(DEC-111 不足→标 smoke-only);(5) 播放时无 OPC/TTS(DEC-105 Option E 拒绝);(6) 无 `/data/joi-voice-lab` 除非后续 WP 授权;(7) 不提交音频/二进制;(8) 仅净化 URL;(9) S5/DEC-117 self-trigger-safe(无 live mic 环路)。
  Gates for Stage 5: (1) both gates `"true"`; (2) dev-only; (3) manual click, no autoplay; (4) smoke-safe/reviewed assets only; (5) no OPC/TTS at playback; (6) no `/data/joi-voice-lab` unless a later WP authorizes; (7) no audio/binary committed; (8) sanitized URL only; (9) S5/DEC-117 self-trigger-safe.

## "安全非破坏路径是否已存在?" / "Does a safe non-breaking path already exist?"

**是**。既有 HTTP artifact route + Debug Console `<audio>`(双 gate)。Stage 5 可在此既有路径、用 smoke-safe 资产、无需新契约代码地受控可听。若需新代码(stage 资产 / 手动按钮),另立独立受控 WP。
**Yes.** The existing HTTP artifact route + Debug Console `<audio>` (dual gate). Stage 5 can run a controlled audible smoke on this path with smoke-safe assets and no new contract code. If new code is needed (staging an asset / a manual button), that is a separate controlled WP.

## 红线 / Redlines

不改 WS schema/`ServerMessage`/`ClientMessage`/`tts_chunk`(永久);无 binary WS 音频;本 WP 不加新 endpoint;无 autoplay;无 roadshow default;无 runtime-triggered 播放(reserved gate 不动);不暴露 raw path/base64;播放时不调 OPC/TTS;不提交音频/二进制;不触 `/data/joi-voice-lab`。
No WS schema/`ServerMessage`/`ClientMessage`/`tts_chunk` change (permanent); no binary WS audio; no new endpoint this WP; no autoplay; no roadshow default; no runtime-triggered playback (reserved gate untouched); no raw path/base64 exposure; no OPC/TTS at playback; no audio/binary committed; no `/data/joi-voice-lab`.

## 非声明 / Non-claims

不改 DEC-079/080/105/108/111/117 任一边界;不实现契约代码;不声明覆盖充分(DEC-111);不授权产品 runtime 播放;client-visible URL ≠ autoplay ≠ runtime trigger。
It changes no DEC-079/080/105/108/111/117 boundary; implements no contract code; claims no sufficient coverage (DEC-111); authorizes no product runtime playback; a client-visible URL ≠ autoplay ≠ runtime trigger.

## 后续门 / Follow-up gates

Stage 5(`WP-VOICE-MICRO-RESPONSE-RUNTIME-AUDIBLE-SMOKE-...`)必须用本契约;若无本地 smoke-safe 资产(不触 OPC、不入 Git 二进制),Stage 5 报阻塞。binary `tts_chunk` / WS 音频 / 新 endpoint 仍属独立未来 DEC(DEC-080 deferral)。
Stage 5 must use this contract; if no local smoke-safe asset exists (without OPC / Git binary), Stage 5 reports a blocker. Binary `tts_chunk` / WS audio / new endpoint remain a separate future DEC.

## Acceptance Criteria / 验收标准

DEC-119 + 本文档落地于 baseline `ce67956`;传输裁定、client-visible vs server-internal 划分、dev-only vs runtime 区分、gate 集、roadshow 安全、default-off、"安全非破坏路径已存在"结论均写清且 docs-only;红线与 DEC-079/080/105/108/117 一致;`docs:check-bilingual` 与 `after:verify` 全绿。
DEC-119 and this document land on baseline `ce67956`; the transport decision, the client-visible vs server-internal split, the dev-only vs runtime distinction, the gate set, roadshow safety, default-off, and the "a safe non-breaking path already exists" finding are written clearly and docs-only; redlines consistent with DEC-079/080/105/108/117; `docs:check-bilingual` and `after:verify` fully green.

## 参考 / References

- `DECISION_LOG.md` DEC-119、DEC-079、DEC-080(Doc 82)、DEC-105(Doc 118)、DEC-108、DEC-111、DEC-117(Doc 144)
- `src/types.ts`(`ServerMessage`/`ClientMessage`/`tts_chunk`,永久冻结)、`src/providers/interfaces.ts`(`StreamingTTSProvider`,永久冻结)
- `src/websocket/server.ts`、`src/websocket/audioRoute.ts`(`/audio/tts-audio/`,非冻结)、`public/debug.html`、`public/debug-console-micro-response-manual-review-observer.js`
- `src/providers/cosyVoiceTtsProvider.ts`(`artifacts/tts-audio/<session>/<turn>.wav`)
- `scripts/joi-after-action-gate.sh`(`PERMANENT_FROZEN_PATHS` / `FROZEN_PATTERNS`)
