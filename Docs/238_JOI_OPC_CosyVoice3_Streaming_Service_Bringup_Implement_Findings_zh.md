# JOI OPC CosyVoice3 Streaming Service Bringup Implement Findings
# JOI OPC CosyVoice3 流式服务 Bringup 实测结论

Document ID: 238
Status: REVIEW READY / NO_COMMIT
WP: WP-JOI-OPC-COSYVOICE3-STREAMING-SERVICE-BRINGUP-IMPLEMENT-01
Execution side: Win11 / Cursor / Codex -> Remote SSH -> HIMO-KL-JOI -> bounded OPC temporary sidecar probe
Repo: `/home/agent/Joi_Prototype`
Baseline: `153fed119382c2d241fec46e3828a5d30343e12b`
Date: 2026-06-26

## 1. Status

Primary classification:

`OPC_COSYVOICE3_STREAMING_TEMP_SERVICE_WORKS_BUT_CHUNK_FORMAT_NEEDS_ADAPTER`

中文结论：在不修改现有 8897 artifact 服务、不改生产路由、不安装依赖、不下载模型的前提下，本 WP 在 OPC 上启动了一个临时 local-only CosyVoice3 streaming sidecar。该 sidecar 能从现有 CosyVoice3 模型的 `stream=True` yield 中输出早于完整响应结束的可播放 WAV chunk，并完成两次 bounded probe。由于协议是临时 HTTP chunked binary frames，HIMO 仍需要一个明确的 consumer adapter，才能进入浏览器/Owner 侧 streaming vertical slice。

Non-change status:

- existing OPC artifact service `joi-cosyvoice3-opc-a1` left untouched;
- existing ASR / Gemma services left untouched;
- persistent HIMO -> OPC tunnels left untouched;
- no production provider route / model / interface change;
- no HIMO runtime integration;
- no browser E2E;
- no `/recognize` call;
- no existing artifact `/synthesize` call;
- no package install or model download;
- no `.env` or secret touch;
- no raw prompt, raw memory, provider body, raw audio, PCM, base64, or blob export;
- temporary sidecar stopped before final;
- no stage / commit / push in this WP.

## 2. Purpose

Doc 237 concluded that OPC had CosyVoice3 streaming primitives but no exposed JOI streaming service. This WP tested whether a bounded local-only sidecar could safely load the existing model, expose a minimal streaming endpoint, and produce first playable audio before full response completion.

中文解释：这不是生产服务上线，也不是 HIMO provider wiring。它只回答一个窄问题：OPC 现有 CosyVoice3 代码和模型是否能通过临时本地端口产出可被 HIMO 下一步消费的早期音频块。

## 3. Preflight And Safety Gates

HIMO repo gate:

- HEAD: `153fed119382c2d241fec46e3828a5d30343e12b`;
- origin/main: `153fed119382c2d241fec46e3828a5d30343e12b`;
- tracked dirty files before edits: none;
- unexpected untracked files before edits: none;
- allowed Walla WEM untracked report: one, untouched and unread.

OPC safety gate:

- persistent HIMO TTS tunnel before/after: `127.0.0.1:18897 -> OPC 127.0.0.1:8897`, ssh pid `2593271`, still listening after cleanup;
- persistent HIMO ASR tunnel before/after: `127.0.0.1:18900 -> OPC 127.0.0.1:18900`, ssh pid `1858678`, still listening after cleanup;
- OPC existing artifact service before: `ok=true`, `service=joi-cosyvoice3-opc-a1`, `status=ready`, `request_count=274`, `ok_count=274`, `fail_count=0`, `sample_rate=24000`;
- OPC existing artifact service after: `ok=true`, `service=joi-cosyvoice3-opc-a1`, `status=ready`, `request_count=274`, `ok_count=274`, `fail_count=0`;
- port `8898` before start: free;
- port `8898` after cleanup: free;
- GPU selection: temporary sidecar used `CUDA_VISIBLE_DEVICES=1` to avoid the existing artifact service GPU allocation.

## 4. Temporary Sidecar

| Field | Value |
| --- | --- |
| temp dir | `/tmp/joi-opc-cosyvoice3-streaming-implement-20260625T184821Z` |
| script | `/tmp/joi-opc-cosyvoice3-streaming-implement-20260625T184821Z/cosyvoice3_streaming_sidecar.py` |
| bind | `127.0.0.1:8898` |
| pid | `42325` |
| service name | `joi-cosyvoice3-streaming-sidecar-temp` |
| load_s | `9.472` |
| sample_rate | `24000` |
| repo_commit | `074ca6d` |
| protocol | `http_chunked_binary_frames` |
| chunk audio format | `wav_complete_per_chunk` |
| cleanup | stopped only pid `42325`; port `8898` released |

The sidecar loaded the existing local model from `/data/joi-voice-lab/models/Fun-CosyVoice3-0.5B` with offline environment flags and used the existing canonical JOI reference asset. It did not log request bodies or raw audio and did not change persistent service files.

## 5. Streaming Probe Metrics

Probe count:

- streaming endpoint probes: `2`;
- artifact `/synthesize` calls: `0`;
- ASR `/recognize` calls: `0`.

Metrics output path:

`/tmp/joi-opc-cosyvoice3-streaming-implement-20260625T184821Z/streaming_probe_metrics.json`

| Probe | Request class | Chars | First byte | First chunk | First playable | Total | Chunks | Playable chunks | Chunk size classes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | `synthetic_public_short_cn` | 8 | `3338ms` | `3338ms` | `3338ms` | `3645ms` | 2 | 2 | `32-128KB`, `32-128KB` |
| 2 | `synthetic_public_short_cn` | 24 | `1433ms` | `1433ms` | `1433ms` | `3608ms` | 3 | 3 | `32-128KB`, `>=128KB`, `32-128KB` |

Observed stream behavior:

- content type: `application/x-joi-wav-chunks`;
- transfer encoding: `chunked`;
- chunk protocol header: `http-chunked-binary-frames`;
- chunk audio format header: `wav-complete-per-chunk`;
- first byte before full response: yes;
- first chunk before full response: yes;
- first playable before full artifact completion: yes;
- chunks independently playable: yes;
- end frame observed: yes.

Interpretation: the sidecar provides real streaming-at-HTTP-response-layer behavior and gives independently playable audio chunks before response completion. It is still not a production route because HIMO does not yet implement this custom chunk protocol.

## 6. Adapter Implication For HIMO

The next HIMO vertical slice should treat this as a temporary protocol contract:

- `POST /stream_synthesize` returns HTTP chunked body;
- each non-final HTTP chunk payload starts with `JOI-CHUNK <index> <byteLength> wav\n` followed by a complete WAV byte sequence;
- final payload is `JOI-END <count>\n`;
- consumer must parse frames incrementally;
- consumer must enqueue/play each complete WAV chunk as it arrives;
- evidence must record first byte, first chunk, first playable, response end, chunk count, chunk size classes, independent-playability, and cancellation status;
- browser playback truth must remain chunk-level and bounded;
- production route must remain unchanged until a later gated WP.

Because each chunk is a complete WAV, the browser/HIMO adapter can start with a simple queued artifact playback model before moving to lower-level MediaSource/WebCodecs/PCM streaming.

## 7. Remaining Risks

Known limitations:

- the sidecar is temporary and manually started/stopped;
- the chunk protocol is not yet a stable HIMO provider contract;
- client cancel / connection-close behavior was not stress-tested in this WP;
- chunk cadence was proven on two short synthetic probes only;
- final production deployment still needs supervised service design, logs, health policy, cleanup policy, and failure handling;
- product latency still depends on LLM first speakable timing, browser queueing, and playback gap behavior.

No install or model download was required for this WP. If future productionization requires dependency changes, that must be a separate OPC service WP.

## 8. Decision Matrix

| Question | Answer |
| --- | --- |
| existing artifact service preserved? | yes |
| existing artifact service counters changed? | no, stayed `274/274/0` |
| temp streaming service started? | yes |
| temp streaming service stopped before final? | yes |
| port `8898` released? | yes |
| first byte before full response? | yes |
| first chunk before full response? | yes |
| first playable before full completion? | yes |
| chunks independently playable? | yes, complete WAV per chunk |
| HIMO adapter required? | yes |
| install/model download required? | no |
| `/recognize` called? | no |
| existing `/synthesize` called? | no |
| production route change? | no |
| persistent tunnel lifecycle action? | no |
| HIMO vertical slice can start next? | yes, as a gated adapter/consumer WP |
| second provider spike? | keep as parallel fallback, not a blocker for the next CosyVoice3 streaming adapter slice |

## 9. Recommendation

Recommended next WP:

`WP-JOI-TTS-COSYVOICE3-STREAMING-VERTICAL-SLICE-01`

Scope recommendation:

- start from the proven temporary HTTP chunked WAV-frame protocol;
- add a default-off HIMO streaming consumer/provider adapter;
- keep current artifact `/synthesize` route as fallback;
- do not switch production route;
- expose evidence for first byte / first chunk / first playable / chunk playback truth;
- run synthetic and bounded runtime smoke before Owner audible UX tests;
- retain the second-provider low-TTFA spike as a parallel fallback if CosyVoice3 chunk cadence or quality remains insufficient.

If the HIMO adapter confirms real earlier first audio but continuation gaps remain, follow with:

`WP-JOI-TTS-COSYVOICE3-STREAMING-PLAYBACK-GAP-REDUCTION-01`

## 10. Non-Goals Confirmed

This WP did not:

- switch production runtime routes;
- modify provider interfaces;
- modify `providerFactory`;
- wire streaming into HIMO runtime;
- wire a second provider into runtime;
- wire Gemma into JOI runtime;
- restart or stop Gemma tmux service;
- install packages;
- download models;
- edit `.env` or print secrets;
- print raw prompts, memory context, provider request bodies, raw audio, PCM, base64, or blobs;
- touch Walla WEM;
- start browser E2E;
- call `/recognize`;
- call existing artifact `/synthesize`;
- kill/restart existing OPC artifact TTS or ASR services;
- kill/recreate/cleanup persistent HIMO -> OPC tunnels;
- bind public interfaces;
- stage, commit, or push.
