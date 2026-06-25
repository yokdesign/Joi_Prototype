# JOI OPC CosyVoice3 Streaming Service Bringup Findings
# JOI OPC CosyVoice3 流式服务 Bringup 结论

Document ID: 237
Status: REVIEW READY / NO_COMMIT
WP: WP-JOI-OPC-COSYVOICE3-STREAMING-SERVICE-BRINGUP-01
Execution side: Win11 / Cursor / Codex -> Remote SSH -> HIMO-KL-JOI -> bounded OPC inspection
Repo: `/home/agent/Joi_Prototype`
Baseline: `4c60dacbfbfd63868a59015dfeecee2e84d7aaf5`
Date: 2026-06-26

## 1. Status

Primary classification:

`OPC_COSYVOICE3_STREAMING_CODE_PRESENT_BUT_SERVICE_BRINGUP_BLOCKED`

中文结论：OPC 上的 CosyVoice3 checkout 和模型代码确实包含 `stream=True` / bi-streaming 相关能力；但当前常驻 `joi-cosyvoice3-opc-a1` 服务是 artifact-only wrapper，并没有暴露 local-only streaming HTTP / SSE / WebSocket / gRPC endpoint。本 WP 没有启动临时 streaming 服务，因为安全 bringup 条件不满足：没有现成可复用的 local-only streaming server script，启动 Gradio 或新 wrapper 会重复加载大模型并进入单独服务实现范围。

English summary: streaming primitives are present in the local CosyVoice3 code, but the deployed JOI OPC service remains a complete-WAV artifact service. A safe temporary streaming endpoint was not started.

Non-change status:

- production JOI runtime route unchanged;
- HIMO provider interfaces unchanged;
- `providerFactory` unchanged;
- existing OPC artifact service untouched;
- existing ASR / Gemma services untouched;
- persistent HIMO -> OPC tunnels untouched;
- no browser E2E;
- no stage / commit / push in this WP.

## 2. Purpose

Doc 236 concluded that upstream CosyVoice3 streaming capability and JOI's current deployed TTS path are different layers. This WP moved before the second-provider spike to answer a narrower infrastructure question: can OPC safely expose a CosyVoice3 streaming service that HIMO can later consume?

中文解释：如果 OPC 已经有安全的流式 endpoint，那么下一步可以直接做 HIMO vertical slice；如果 OPC 只有 artifact wrapper，即使 HIMO provider 改成 stream reader 也没有可消费的流。

## 3. Existing Artifact Service Status

Existing route through HIMO:

- HIMO local tunnel: `127.0.0.1:18897 -> OPC 127.0.0.1:8897`;
- OPC service process: `cosyvoice3_http_service.py --host 127.0.0.1 --port 8897`;
- service name: `joi-cosyvoice3-opc-a1`;
- health: HTTP 200, `ok=true`, `status=ready`, `sample_rate=24000`;
- request counters at inspection: `request_count=274`, `ok_count=274`, `fail_count=0`;
- artifact service route: `POST /synthesize { text, request_id, speed } -> audio/wav`;
- wrapper behavior: writes `Content-Length` and a complete WAV body.

The artifact service was only health-checked in this WP. No `/synthesize` call was made during this WP.

## 4. OPC Inspection Result

Bounded inspection was limited to documented/known paths:

- `/data/joi-voice-lab/services/cosyvoice3-http/`;
- `/data/joi-voice-lab/src/CosyVoice`;
- `/data/joi-voice-lab/models/Fun-CosyVoice3-0.5B` shallow presence only.

Current wrapper evidence:

- `cosyvoice3_http_service.py` loads `AutoModel(model_dir=...)` once into `ServiceState`.
- `ServiceState.synthesize(...)` calls `self.model.inference_zero_shot(..., stream=False, speed=speed)`.
- It concatenates generated chunks with `torch.cat(chunks, dim=1)`.
- It converts the full tensor to WAV bytes and sends a single complete `audio/wav` response.
- No `/stream`, `/synthesize_stream`, SSE, WebSocket, gRPC, or route listing endpoint was found in this wrapper.

Upstream/local code evidence:

- `cosyvoice/cli/cosyvoice.py` exposes `inference_sft`, `inference_zero_shot`, `inference_cross_lingual`, and related paths with a `stream=False` default and `stream` parameter passed to `self.model.tts(...)`.
- `cosyvoice/cli/model.py` contains stream-mode token accumulation and repeated `yield {'tts_speech': ...}` while generation continues.
- `cosyvoice/llm/llm.py` contains `inference_bistream` and CosyVoice3-specific comments around bi-stream sequence handling.
- `webui.py` exposes a stream mode radio and `gr.Audio(..., streaming=True)` for Gradio streaming playback.

Interpretation: streaming code is present locally, but not packaged as a safe JOI OPC service endpoint.

## 5. Temporary Bringup Result

Temporary streaming service started: **No**.

Reason:

1. Current resident service is artifact-only and has no streaming endpoint flag.
2. The only ready service script is `run_cosyvoice3_http_service.sh`, which starts the same artifact wrapper on a port.
3. The upstream Gradio `webui.py` has streaming UI behavior, but starting it would create a separate UI server, likely duplicate-load the model, and is not a bounded JOI local-only service contract.
4. A safe streaming endpoint would require writing or approving a new OPC service wrapper that converts `stream=True` yielded tensors into a documented HTTP chunked/SSE/WebSocket protocol.
5. This WP explicitly avoided production route changes, provider wiring, package installs, model downloads, persistent service edits, and duplicate model bringup risk.

Measured streaming endpoint timings: not available.

| Metric | Result |
| --- | --- |
| temporaryStreamingPort | none |
| temporaryStreamingProtocol | none |
| streaming endpoint probes | 0 |
| firstByteDeltaMs | not measured |
| firstChunkDeltaMs | not measured |
| firstPlayableDeltaMs | not measured |
| chunkCount | not measured |
| chunks independently playable | not determined |

## 6. Streaming Feasibility Conclusion

Primary classification:

`OPC_COSYVOICE3_STREAMING_CODE_PRESENT_BUT_SERVICE_BRINGUP_BLOCKED`

OPC can plausibly support a streaming service with the resident code and model, but it is not ready for HIMO vertical slice today. The missing piece is not model download or upstream capability; it is a safe, documented OPC local-only streaming service contract.

Second-provider spike recommendation: **parallel**.

Reason: CosyVoice3 streaming is promising but still requires OPC service implementation before HIMO can consume it. Product latency risk remains high enough that a second low-TTFA provider path should remain a parallel/backup workstream.

## 7. Required HIMO Follow-Up If Streaming Becomes Viable

When OPC exposes a streaming endpoint, HIMO will still need a gated vertical slice:

- provider consumes stream/chunks instead of waiting for `arrayBuffer()`;
- evidence records first byte, first audio chunk, first playable chunk, response end, chunk count, chunk size classes, and cancellation status;
- browser playback uses a chunk queue or streaming audio path, not only completed artifact URI playback;
- playback truth reports started/ended/canceled per chunk;
- underrun and continuation gaps become explicit evidence fields;
- no provider interface default route change until the gated slice passes.

## 8. Required OPC Follow-Up Before HIMO Vertical Slice

Recommended OPC service work:

- create a local-only streaming service endpoint bound to `127.0.0.1` on a non-production port;
- keep existing 8897 artifact service unchanged;
- expose a simple health endpoint and a bounded streaming synthesis endpoint;
- define protocol explicitly: HTTP chunked WAV fragments, SSE metadata + binary fetch, WebSocket binary frames, or another documented contract;
- measure first byte, first yielded tensor, first playable audio, full completion, and chunk cadence;
- support client connection close/cancel or document if not supported;
- keep logs bounded and avoid request body/prompt/audio dumps;
- avoid public bind, persistent config changes, package/model downloads, and production route changes until separately authorized.

## 9. Decision Matrix

| Question | Answer |
| --- | --- |
| artifact service preserved? | yes |
| streaming code present? | yes, in local CosyVoice3 checkout |
| streaming service running? | no |
| existing service only artifact wrapper? | yes |
| first byte before full response for streaming? | not measured; no streaming endpoint |
| first playable before full artifact? | not measured; no streaming endpoint |
| config-only enablement? | no |
| install/download required? | no model download observed for current code, but service implementation is required |
| HIMO provider change required? | yes |
| browser change required? | yes |
| next WP | `WP-JOI-OPC-COSYVOICE3-STREAMING-SERVICE-BRINGUP-IMPLEMENT-01` |

## 10. Recommendation

Recommended next WP:

`WP-JOI-OPC-COSYVOICE3-STREAMING-SERVICE-BRINGUP-IMPLEMENT-01`

Why not HIMO vertical slice yet: HIMO has no actual streaming endpoint to consume. The next WP should implement or bring up a bounded OPC-local streaming service contract first. After that, run `WP-JOI-TTS-COSYVOICE3-STREAMING-VERTICAL-SLICE-01`.

## 11. Non-Goals Confirmed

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
- print raw prompts, memory context, provider request bodies, raw audio, PCM, or base64;
- touch Walla WEM;
- start browser E2E;
- call `/recognize`;
- call `/synthesize`;
- kill/restart existing OPC artifact TTS or ASR services;
- kill/recreate/cleanup persistent HIMO -> OPC tunnels;
- bind public interfaces;
- emit roadshow signals;
- stage, commit, or push.
