---
record_id: 2026-06-02_wp-voice-rt-p-a3-audio-transport_main-voice-artifact-route
wp_id: WP-VOICE-RT-P-A3-AUDIO-TRANSPORT-IMPLEMENT
status: Operational · Smoke Evidence · Non-frozen
executed_at: 2026-06-02（UTC+8）
archived_at: 2026-06-02（UTC+8）
executing_worker: Win11 · Codex GPT-5.5 → HIMO-KL-JOI
canonical_source: HIMO-KL-JOI VPS
repo: /home/agent/Joi_Prototype
baseline_commit: f7f0e49
runtime_scope: HIMO 8891 unchanged; no restart
---

# WP-VOICE-RT-P-A3-AUDIO-TRANSPORT-IMPLEMENT — Main Voice artifact route

## §0. 结论 / Conclusion

A3 completed as a minimal Main Voice audio transport over the existing GAP-04 audio artifact route. The current contract was sufficient, so no HARD STOP gap was triggered.

A3 作为最小 Main Voice 音频传输片完成，完全复用既有 GAP-04 audio artifact route。现有 contract 足够承载本片，因此没有触发 HARD STOP gap。

## §1. 承载性判定 / Contract Fit

Existing route and message fields were sufficient:

- `turn_finished` already carries `sessionId` plus `payload.turnId`.
- `src/websocket/audioRoute.ts` already serves `GET` and `HEAD` on `/audio/tts-audio/<sessionId>/<filename>`.
- The route already accepts `.mp3`, `.wav`, and `.opus` filenames.
- A2 `CosyVoiceTtsProvider` already writes WAV files to gitignored `artifacts/tts-audio/<safeSessionId>/<safeTurnId>.wav`.
- The Debug Console already had a post-`turn_finished` audio widget, but it only probed legacy `.mp3` artifacts.

现有字段与 route 足够：`turn_finished` 已有 `sessionId` 与 `payload.turnId`；`audioRoute.ts` 已支持 `/audio/tts-audio/<sessionId>/<filename>` 的 `GET/HEAD`；route 已允许 `.mp3/.wav/.opus`；A2 provider 已将 CosyVoice WAV 落入 gitignored artifact 路径。A3 只需要把 debug 页的 MP3-only 探测扩展成 Main Voice `.wav → .mp3 → .opus` 候选探测。

## §2. 实现范围 / Implemented Scope

Changed implementation surface:

- `public/debug.html`
  - Renamed the existing TTS playback widget as Main Voice audio playback.
  - Added route-safe client-side segment normalization matching A2 provider behavior.
  - Added `audioArtifactCandidates(sessionId, turnId)` with `.wav` first, then `.mp3`, then `.opus`.
  - Kept `fetch(candidate.url, { method: "HEAD" })` as metadata-only preflight before setting `<audio>.src`.
  - Kept playback explicit through visible audio controls; no autoplay.
  - Updated Voice Cockpit copy so the existing audio route is no longer shown as disabled after A3.

- `tests/ui/debugConsoleLayout.test.ts`
  - Added A3 sentinel tests for candidate order, existing route reuse, `turn_finished` hook, no new endpoint, no WebSocket audio field, and no autoplay.

实现只触碰 Debug Console 与 UI sentinel 测试。没有修改 provider interface、orchestrator、contracts、routing schema、WebSocket schema、Unity-facing surface、micro-response、mixer、AEC 或 OPC service。

## §3. 验证 / Validation

Executed on HIMO-KL-JOI from `/home/agent/Joi_Prototype`:

| Check | Result | Evidence |
| --- | --- | --- |
| Preflight baseline | PASS | HEAD = origin/main = `f7f0e49`; status only allowed Walla WEM untracked report |
| UI sentinel test | PASS | `npm run test:unit -- tests/ui/debugConsoleLayout.test.ts` → `369 passed` |
| TypeScript build | PASS | `npm run build` → `tsc -p tsconfig.json` succeeded |
| Full after-action gate | PASS | `npm run after:verify` → build PASS, tests `1933 passed | 2 skipped` |
| Runtime health | PASS | `GET http://127.0.0.1:8891/health` → `200`, `{"ok":true,"service":"joi-phase1-prototype"}` |
| Existing audio route | PASS | `HEAD /audio/tts-audio/a2-smoke/V1-002.wav` → `200`, `content-type: audio/wav`, `content-length: 65324` |
| Live `/debug.html` on current 8891 | NOT_RUN / LIMITATION | `GET /debug.html` returned `404`; runtime was not restarted or reloaded per redline |

浏览器/运行中 debug 页未声明通过：当前 8891 并不服务 `/debug.html`（404），且本 WP 红线禁止为了验证而重启 runtime。因此本记录只声明静态文件、测试与 audio route 通过，不声明 live browser visual pass。

## §4. 红线自核 / Redline Self-check

- No new HTTP endpoint.
- No WebSocket schema change.
- No Unity connection.
- No micro-response implementation.
- No mixer implementation.
- No AEC implementation.
- No OPC execution.
- No model download.
- No inference.
- No audio generation.
- No vendor API/key.
- No real voice / camera / mic / sensor.
- No runtime restart.
- No Git binary / audio artifact commit.
- No frozen docs modified.
- Walla WEM untouched.
- Google Drive mirror untouched.

## §5. 状态 / Status

A3 is complete for the scoped debug-console Main Voice artifact transport. It enables the frontend to discover and play A2-produced WAV artifacts over the existing audio route once a runtime turn produces a persisted artifact.

A3 在限定范围内完成：Debug Console 可在 turn 完成后经既有 audio route 发现并播放 A2 产生的 Main Voice WAV artifact。下一阶段若要把真实 CosyVoice provider 接入实际 duplex turn flow，应作为新的 WP 明确授权，并继续保持 endpoint/schema 边界。

## Bilingual Format Repair Addendum / 双语格式修复附录 (2026-06-04)

本附录仅修复本 MTRS record 的双语说明覆盖。它不改变原始执行结果、metrics、hash、artifact path、Owner feedback、validation result、baseline 或 follow-up gate。

This addendum repairs bilingual explanatory coverage for this MTRS record only. It does not change the original execution result, metrics, hashes, artifact paths, Owner feedback, validation result, baseline, or follow-up gate.

### A. Summary / 摘要

A3 记录 Main Voice audio transport over existing artifact route，证明现有 route 足以承载本阶段完整 WAV artifact playback。

A3 records Main Voice audio transport over the existing artifact route and proves the current route is sufficient for this-stage full-WAV artifact playback.

### B. Redlines / 红线

它没有新增 endpoint、WebSocket field、schema、provider interface、Unity 或 autoplay；live browser pass 未在 runtime 8891 上声称。

It adds no endpoint, WebSocket field, schema, provider interface, Unity behavior, or autoplay; no live-browser pass is claimed on runtime 8891.

### C. Validation / 验证

原有 Validation / Evidence 表格仍为权威记录；本附录不新增或伪造任何命令输出、测试结果、音频结果或 OPC 结果。

The original Validation / Evidence tables remain authoritative. This addendum adds or fabricates no command output, test result, audio result, or OPC result.

### D. Next WP / 后续 WP

后续若要 streaming 或 duplex wiring，必须按 DEC-080 / later WP 分阶段推进。

Any later streaming or duplex wiring must proceed through DEC-080 / later staged WPs.
