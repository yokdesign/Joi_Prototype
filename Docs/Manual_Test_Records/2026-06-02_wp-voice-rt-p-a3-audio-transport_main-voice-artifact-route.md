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
