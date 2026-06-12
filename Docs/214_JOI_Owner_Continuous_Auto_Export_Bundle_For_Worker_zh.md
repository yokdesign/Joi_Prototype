# Doc 214 — JOI Owner Continuous Auto Export Bundle for Worker

# Doc 214 — JOI Owner Continuous 自动导出包供 worker 读取

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/214_JOI_Owner_Continuous_Auto_Export_Bundle_For_Worker_zh.md` |
| 状态 / Status | Operational · Implementation Note · Non-frozen |
| WP | `WP-VOICE-R1-D-AUTO-EXPORT-BUNDLE-FOR-WORKER` |
| Applicable Base | `ddd4204` |
| 日期 / Date | 2026-06-12 |
| 执行端 / Execution side | Win11 Codex -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | dev/debug export implementation · NOT DEC |
| Frozen impact | none |

## 1. 目的 / Purpose

本 WP 在 Owner Continuous 浏览器验证路径上增加自动导出包，使 worker 不需要依赖 Owner 手动下载四个 JSON 文件，也能在 HIMO 上读取最近一次 transcript、log、latency、downlink 证据。

This WP adds an automatic export bundle to the Owner Continuous browser validation path so a worker can inspect the latest transcript, log, latency, and downlink evidence on HIMO without depending on the Owner to manually download four JSON files.

## 2. 背景 / Context

`ddd4204` 已修复浏览器自动播放 arming 并加入 waveform voice UI；Owner 确认 V3 smoke 中 JOI 已自动出声。后续 R1-D 需要更长的 20-30 turn 验证，但 worker 需要能稳定读取浏览器端播放记录和转写记录，否则每次都要手动收集下载文件。

`ddd4204` fixed browser autoplay arming and added the waveform voice UI; the Owner confirmed that JOI spoke automatically during the V3 smoke. The later R1-D 20-30 turn validation needs stable worker-readable browser playback and transcript evidence, otherwise each run still requires manual download collection.

## 3. 改动 / Changes

新增 `src/websocket/ownerContinuousExportRoute.ts`，提供 dev/debug HTTP route `POST /debug/owner-continuous-exports`。浏览器发送的 bundle 会被写入 `/tmp/joi-owner-continuous-exports/<sessionId>/<timestamp>/`，并同步更新 `/tmp/joi-owner-continuous-exports/latest/manifest.json`。

`src/websocket/ownerContinuousExportRoute.ts` was added and exposes the dev/debug HTTP route `POST /debug/owner-continuous-exports`. Browser-posted bundles are written under `/tmp/joi-owner-continuous-exports/<sessionId>/<timestamp>/`, and `/tmp/joi-owner-continuous-exports/latest/manifest.json` is updated at the same time.

`public/debug.html` 在 `?ownerContinuousVoiceV0=1&ownerContinuousAutoExportV0=1` 时启用自动导出。触发点包括 `turn_finished`、真实播放结束或 Owner barge-in、Stop mic final flush，以及 `visibilitychange=hidden` / `beforeunload` 的 best-effort beacon flush。普通运行不带 gate 时保持 inert。

`public/debug.html` enables automatic export only when `?ownerContinuousVoiceV0=1&ownerContinuousAutoExportV0=1` is present. Triggers include `turn_finished`, real playback completion or Owner barge-in, Stop mic final flush, and best-effort beacon flush on `visibilitychange=hidden` / `beforeunload`. Normal runs without the gate remain inert.

## 4. Worker 读取方式 / Worker Read Path

worker 可以直接读取 latest manifest，也可以通过 8894 的 debug GET route 读取同一份 JSON。

A worker can read the latest manifest directly from disk, or read the same JSON through the 8894 debug GET route.

```bash
cat /tmp/joi-owner-continuous-exports/latest/manifest.json
curl -s http://127.0.0.1:8894/debug/owner-continuous-exports/latest
curl -s http://127.0.0.1:8894/debug/owner-continuous-exports/latest/transcript
curl -s http://127.0.0.1:8894/debug/owner-continuous-exports/latest/log
curl -s http://127.0.0.1:8894/debug/owner-continuous-exports/latest/latency
curl -s http://127.0.0.1:8894/debug/owner-continuous-exports/latest/downlink
```

## 5. Manifest 结构 / Manifest Shape

manifest 包含 `version`、`sessionId`、`captureId`、`exportedAt`、四个文件路径、HTTP latest route，以及摘要字段 `turnCount`、`playbackRecordsCount`、`hasPlayedTrue`、`snapshotBytesRatio`。

The manifest contains `version`, `sessionId`, `captureId`, `exportedAt`, four file paths, HTTP latest routes, and summary fields: `turnCount`, `playbackRecordsCount`, `hasPlayedTrue`, and `snapshotBytesRatio`.

```json
{
  "version": "owner-continuous-auto-export-v1",
  "sessionId": "debug-abc123",
  "captureId": "owner-auto-example",
  "exportedAt": 1781111111000,
  "files": {
    "transcript": { "name": "owner-continuous-voice-transcript-1781111111000.json", "path": "/tmp/joi-owner-continuous-exports/debug-abc123/1781111111000/owner-continuous-voice-transcript-1781111111000.json", "bytes": 1234 },
    "log": { "name": "owner-continuous-voice-log-1781111111000.json", "path": "/tmp/joi-owner-continuous-exports/debug-abc123/1781111111000/owner-continuous-voice-log-1781111111000.json", "bytes": 2345 },
    "latency": { "name": "realtime-latency-report-1781111111000.json", "path": "/tmp/joi-owner-continuous-exports/debug-abc123/1781111111000/realtime-latency-report-1781111111000.json", "bytes": 3456 },
    "downlink": { "name": "downlink-lag-report-1781111111000.json", "path": "/tmp/joi-owner-continuous-exports/debug-abc123/1781111111000/downlink-lag-report-1781111111000.json", "bytes": 4567 }
  },
  "http": {
    "manifest": "/debug/owner-continuous-exports/latest",
    "transcript": "/debug/owner-continuous-exports/latest/transcript",
    "log": "/debug/owner-continuous-exports/latest/log",
    "latency": "/debug/owner-continuous-exports/latest/latency",
    "downlink": "/debug/owner-continuous-exports/latest/downlink"
  },
  "summary": {
    "turnCount": 1,
    "playbackRecordsCount": 1,
    "hasPlayedTrue": true,
    "snapshotBytesRatio": 0.79
  }
}
```

## 6. 数据边界 / Data Boundary

自动导出复用现有四个 JSON 导出源：Owner Continuous transcript、Owner Continuous log、Realtime Latency report、Downlink Lag report。服务端只做 JSON 写盘和 latest manifest 更新，不读取音频文件，不生成音频，不接 provider，不改变 runtime 行为。

The automatic export reuses the existing four JSON export sources: Owner Continuous transcript, Owner Continuous log, Realtime Latency report, and Downlink Lag report. The server only writes JSON to disk and updates the latest manifest; it does not read audio files, generate audio, connect providers, or change runtime behavior.

服务端会按 key 剥离 raw-audio-like 字段，例如 `pcm16Base64`、`audioBase64`、`rawAudio`、`audioBlob`、`audioData`。`audioUri` 会保留，因为它是播放诊断 metadata，不是音频载荷。

The server strips raw-audio-like fields by key, such as `pcm16Base64`, `audioBase64`, `rawAudio`, `audioBlob`, and `audioData`. `audioUri` is preserved because it is playback diagnostic metadata, not an audio payload.

## 7. 验证 / Validation

新增服务端测试覆盖：非相关 URL fallthrough、POST 写四个文件和 latest manifest、GET latest manifest / transcript / log / latency / downlink、latest 更新、raw-audio-like 字段剥离且保留 `audioUri`。

New server tests cover unrelated URL fallthrough, POST writing four files and the latest manifest, GET latest manifest / transcript / log / latency / downlink, latest updates, and stripping raw-audio-like fields while preserving `audioUri`.

新增 UI 测试覆盖：Debug Console 引用 `ownerContinuousAutoExportV0` gate、bundle builder、POST route、`turn_finished` / playback end / stop mic / page lifecycle flush 的自动导出 wiring，并确认 bundle builder 不读取 `turnAudio` 或 `currentSrc`。

New UI tests cover the Debug Console references to the `ownerContinuousAutoExportV0` gate, bundle builder, POST route, auto-export wiring after `turn_finished` / playback end / stop mic / page lifecycle flush, and confirm that the bundle builder does not read `turnAudio` or `currentSrc`.

验证结果：`npm run after:verify` 通过，包含 build 通过与 unit tests `2728 passed / 2 skipped`。

Validation result: `npm run after:verify` passed, including a successful build and unit tests `2728 passed / 2 skipped`.

## 8. 非声明 / Non-claims

本 WP 不声明完整 R1-D 浏览器 20-30 turn 验证完成，不改变 provider / ASR / TTS / LLM / registry / WebSocket schema，不重启 OPC / tunnel / provider service，不启动 R1-C / Memory runtime / Unity / R2 / AudioWorklet。

This WP does not claim the full R1-D 20-30 turn browser validation is complete. It changes no provider / ASR / TTS / LLM / registry / WebSocket schema, does not restart OPC / tunnel / provider service, and does not start R1-C / Memory runtime / Unity / R2 / AudioWorklet.
