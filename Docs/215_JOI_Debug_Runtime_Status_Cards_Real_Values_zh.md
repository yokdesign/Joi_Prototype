# Doc 215 — JOI Debug Runtime Status Cards Real Values

# Doc 215 — JOI Debug Runtime 状态卡真实值

| 字段 / Field | 值 / Value |
| --- | --- |
| Doc ID / File | `Docs/215_JOI_Debug_Runtime_Status_Cards_Real_Values_zh.md` |
| 状态 / Status | Operational · Implementation Note · Non-frozen |
| WP | `WP-DEBUG-RUNTIME-STATUS-CARDS-REAL-VALUES` |
| Applicable Base | `6569fa5` local stack |
| 日期 / Date | 2026-06-12 |
| 执行端 / Execution side | Win11 Codex -> HIMO-KL-JOI |
| Canonical source | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | dev/debug diagnostics implementation · NOT DEC |
| Frozen impact | none |

## 1. 目的 / Purpose

本 WP 修正 Debug Console 顶部 cockpit 状态卡的真实数据来源，避免 ASR/TTS/LLM provider 与 runtime 状态在 8894 已经知道配置时仍停留在静态 `not reported` / `unavailable` 占位。

This WP fixes the real data source for the Debug Console cockpit status cards, so ASR/TTS/LLM provider and runtime cards do not remain on static `not reported` / `unavailable` placeholders when 8894 already knows its effective configuration.

## 2. 背景 / Context

Doc 208 先前故意禁止把 UI fallback 或 route label 当成真实 provider health。Owner 后续指出：在 8894 已经以 `ASR_PROVIDER=sensevoice`、`TTS_PROVIDER=cosyvoice`、`LLM_PROVIDER=real` 运行时，Debug Console 仍然显示 `not reported` 会阻碍现场判断。

Doc 208 previously prevented UI fallbacks or route labels from being presented as real provider health. The Owner later pointed out that when 8894 is actually running with `ASR_PROVIDER=sensevoice`, `TTS_PROVIDER=cosyvoice`, and `LLM_PROVIDER=real`, continuing to show `not reported` blocks live diagnosis.

## 3. 改动 / Changes

新增 debug-only HTTP route `GET /debug/runtime-status` / `HEAD /debug/runtime-status`。该 route 只读取安全环境标签、现有 `debug_snapshot` session 摘要和短 TTL provider health probe；不修改 provider、ASR、TTS、LLM、registry、runtime state 或 WebSocket schema。

A debug-only HTTP route, `GET /debug/runtime-status` / `HEAD /debug/runtime-status`, was added. It only reads safe environment labels, existing `debug_snapshot` session summaries, and short-TTL provider health probes; it does not modify providers, ASR, TTS, LLM, registry, runtime state, or the WebSocket schema.

`public/debug.html` 现在轮询 `/debug/runtime-status`，并用返回结果渲染 Runtime Status、ASR Provider、TTS Provider、LLM Provider、Latency 和 Audio Route 卡片。若 endpoint、snapshot、latency 或 latest audio artifact 缺失，UI 显示明确 unknown reason，而不是静态占位。

`public/debug.html` now polls `/debug/runtime-status` and renders Runtime Status, ASR Provider, TTS Provider, LLM Provider, Latency, and Audio Route cards from that response. If the endpoint, snapshot, latency source, or latest audio artifact is missing, the UI shows an explicit unknown reason instead of a static placeholder.

## 4. Endpoint Shape / Endpoint Shape

返回 JSON 的版本为 `debug-runtime-status-v1`，主要字段如下。LLM 只暴露安全 provider/model label（`LLM_MODEL` / `ESCALATION_MODEL` / `UTILITY_MODEL`），不暴露 API URL、key、token 或 secret。

The JSON response version is `debug-runtime-status-v1` and contains the fields below. LLM status exposes only safe provider/model labels (`LLM_MODEL` / `ESCALATION_MODEL` / `UTILITY_MODEL`) and never exposes API URLs, keys, tokens, or secrets.

```json
{
  "version": "debug-runtime-status-v1",
  "runtime": { "status": "healthy", "lastSnapshotAt": 1781111111000, "lastSnapshotAgeMs": 250 },
  "providers": {
    "asr": { "provider": "sensevoice", "target": "http://127.0.0.1:18900/recognize", "health": "ok" },
    "tts": { "provider": "cosyvoice", "target": "http://127.0.0.1:8897/synthesize", "health": "ok" },
    "llm": {
      "provider": "real",
      "targetLabel": "configured real provider",
      "model": "gpt-4o",
      "primaryModel": "gpt-4o",
      "escalationModel": "gpt-4o",
      "utilityModel": "gpt-4o-mini",
      "health": "configured"
    }
  },
  "session": { "sessionId": "debug-session", "turnCount": 2, "playbackRecordsCount": 1 },
  "voice": { "mode": "audio artifact transport", "latestAudioUri": "/audio/tts-audio/debug-session/turn.wav" },
  "latency": { "available": true, "speechEndToAsrFinalMs": { "latest": 120, "p50": 100, "p95": 180 } },
  "safety": { "mode": "normal", "degradedReason": null }
}
```

## 5. Redlines / Redlines

本 WP 没有改 provider factory、ASR provider、TTS provider、LLM provider、registry、WebSocket `ClientMessage` / `ServerMessage` schema、OPC、tunnel、Unity、R2、AudioWorklet 或 Memory runtime。

This WP did not change the provider factory, ASR provider, TTS provider, LLM provider, registry, WebSocket `ClientMessage` / `ServerMessage` schema, OPC, tunnels, Unity, R2, AudioWorklet, or Memory runtime.

## 6. 验证 / Validation

目标测试覆盖 `/debug/runtime-status` endpoint、secret redaction、LLM model label exposure、provider card wiring、unknown reason 文案、Owner Continuous waveform/autoplay 回归，以及 Debug Console layout 哨兵。

The targeted tests cover the `/debug/runtime-status` endpoint, secret redaction, LLM model-label exposure, provider-card wiring, explicit unknown-reason copy, Owner Continuous waveform/autoplay regression, and Debug Console layout sentinels.

```bash
npm run test:unit -- tests/websocket/runtimeStatusRoute.test.ts tests/ui/debugConsoleLayout.test.ts tests/ui/debugConsoleOwnerContinuousVoice.test.ts
npm run build
npm run after:verify
```

## 7. 后续 / Follow-up

本地 commit 完成后，下一步回到 `Smoke Auto Export Bundle Before Push`，只验证 `6569fa5` 的 auto-export runtime smoke。通过后再由 Owner 决定是否普通 push 本地 commit stack。

After the local commit, the next step is to return to `Smoke Auto Export Bundle Before Push` and only validate the `6569fa5` auto-export runtime smoke. If that passes, the Owner can decide whether to ordinary-push the local commit stack.
