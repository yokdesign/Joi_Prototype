# JOI CosyVoice3 BiStreaming Runtime Spike Findings
# JOI CosyVoice3 双向流式运行时 Spike 结论

Document ID: 236
Status: REVIEW READY / NO_COMMIT
WP: WP-JOI-TTS-COSYVOICE3-BISTREAMING-RUNTIME-SPIKE-01
Execution side: Win11 / Cursor / Codex -> Remote SSH -> HIMO-KL-JOI
Repo: `/home/agent/Joi_Prototype`
Baseline: `2b6c882fa0e821f8b576b88e929338e12739428e`
Date: 2026-06-26

## Executive Classification

Primary classification:

`COSYVOICE3_UPSTREAM_STREAMING_SUPPORTED_BUT_DEPLOYMENT_ARTIFACT_ONLY`

中文结论：上游 CosyVoice3 路线可以作为低延迟 TTS 的继续投入方向，但当前 JOI 可达部署不是可直接消费的双向流式音频链路。当前 OPC 暴露的是 `/synthesize` 完整 WAV artifact 路径；HIMO provider 等待完整 `arrayBuffer()`；浏览器播放完整 artifact URI。因此，单靠配置不能把现有链路切成真正 first-byte / first-playable streaming。

English summary: CosyVoice3 remains a plausible low-latency local TTS route, but the currently reachable deployment is artifact-only from JOI's perspective. The service, provider, and browser layers all need streaming-aware work before it can be used as a product-grade continuation lane.

## Layer Separation

| Layer | Finding | JOI impact |
| --- | --- | --- |
| Upstream CosyVoice3 capability | Upstream project and prior project context indicate streaming / bi-streaming is a real CosyVoice3 direction. | Treat as a capability target, not proof that the current OPC service exposes it. |
| OPC service exposure | Current reachable service `joi-cosyvoice3-opc-a1` exposes health plus artifact `/synthesize`; no route listing, docs, OpenAPI, or discovered streaming route. | OPC service bringup is required before HIMO can consume true streaming. |
| HIMO provider consumption | `CosyVoiceTtsProvider` uses POST `/synthesize`, then `await response.arrayBuffer()`, then writes WAV artifacts. | Provider cannot currently surface partial audio from HTTP body first byte. |
| Browser playback path | Owner continuous UI plays completed `audioUri` artifacts and segment WAV files. | Browser needs a streaming/chunk playback lane before user can hear partial TTS as it arrives. |

## Bounded Runtime Probe

Probe window: one health/capability probe and one short `/synthesize` metadata probe only.

Fixed probe text: `Joi 在这里。`

Artifacts were kept under `/tmp/joi-cosyvoice3-bistreaming-probe-*`. Raw audio, base64, PCM, prompt bodies, and secrets were not printed.

| Probe | Result |
| --- | --- |
| Health endpoint | HTTP 200, service `joi-cosyvoice3-opc-a1`, status `ready`. |
| OPTIONS `/synthesize` | HTTP 501, no streaming capability advertised. |
| HEAD `/synthesize` | HTTP 501, no streaming capability advertised. |
| `/openapi.json`, `/docs`, `/redoc`, `/` | HTTP 404, no route listing discovered. |
| POST `/synthesize` | HTTP 200, `Content-Type: audio/wav`, `Content-Length: 103724`. |
| First byte delta | About 1503 ms. |
| Full response delta | About 1699 ms. |
| Downloaded artifact size | 103724 bytes. |

Interpretation: HTTP first byte arrived before full response, but the deployment still returned a complete WAV artifact with a fixed content length. In the current JOI provider, first byte is not playable because provider code waits for the full `arrayBuffer()` before producing an artifact.

## Code Path Evidence

Current CosyVoice provider path:

1. `src/providers/cosyVoiceTtsProvider.ts` posts JSON to `/synthesize`.
2. The provider waits for `response.arrayBuffer()`.
3. Segment output is emitted only after each completed synthesis response is converted to bytes and written as a WAV artifact.
4. Final output merges completed WAV chunks and writes another completed artifact.
5. Browser playback receives `audioUri` and plays artifact files; it does not receive provider-level incremental audio frames.

This means the current vertical slice is segment-artifact playback, not true TTS streaming.

## Synthetic TTFA Projection

The existing synthetic harness was run to compare artifact, chunked, and streaming/realtime target shapes.

| Scenario | Mode | Classification | First audio | First playable | Queue gap |
| --- | --- | --- | --- | --- | --- |
| `cosyvoice-artifact-baseline` | artifact | `WARN_ARTIFACT_MODE_PRODUCT_BLOCKING` | 6125 ms | 3489 ms | 5200 ms |
| `artifact-with-shorter-chunks` | chunked | `WARN_MID_TURN_UNDERRUN_PRODUCT_BLOCKING` | 4076 ms | 2100 ms | 2400 ms |
| `artifact-with-prefetch` | artifact | `WARN_ARTIFACT_MODE_PRODUCT_BLOCKING` | 4076 ms | 2100 ms | 0 ms |
| `streaming-low-ttfa` | streaming | `PASS_SYNTHETIC_HARNESS_READY` | 1696 ms | 420 ms | 0 ms |
| `realtime-transport-target` | realtime | `PASS_REALTIME_TARGET_SYNTHETICALLY_MEETS_BAND` | 930 ms | 180 ms | 0 ms |
| `llm-slow-tts-fast` | streaming | `WARN_LLM_FIRST_TOKEN_PRODUCT_BLOCKING` | 2473 ms | 180 ms | 0 ms |
| `llm-fast-tts-fast` | streaming | `PASS_REALTIME_TARGET_SYNTHETICALLY_MEETS_BAND` | 910 ms | 180 ms | 0 ms |

Product interpretation: artifact optimization can help but cannot reliably reach realtime-feeling speech. A true streaming or realtime transport is still the likely product-grade path.

## Required Changes Before Vertical Slice

| Change | Required | Reason |
| --- | --- | --- |
| OPC service streaming endpoint | Yes | Current service does not expose a discovered streaming / bi-streaming endpoint. |
| HIMO provider streaming reader | Yes | Current provider consumes complete artifacts through `arrayBuffer()`. |
| Browser streaming playback lane | Yes | Current browser plays completed file URIs, not incremental chunks. |
| Provider factory default route change | No for this WP | Default route should remain unchanged until a gated vertical slice proves safety. |
| Production routing change | No for this WP | This spike is findings-only and must not alter production behavior. |

## Config-Only Feasibility

Config-only enablement: **No**.

No existing non-secret configuration was found that turns the current `CosyVoiceTtsProvider` into a streaming audio consumer. `COSYVOICE_TTS_ENDPOINT_PATH` can point to a different path, but without a known streaming endpoint and without provider/browser stream consumption, changing the path would not create product-grade streaming.

## Second-Provider Spike Recommendation

Recommendation: **parallel**.

CosyVoice3 streaming should continue through an OPC service bringup WP, but the second-provider low-TTFA spike should not wait indefinitely. The current evidence says the local CosyVoice3 route is promising but not vertically slice-ready in the deployed stack. Product latency risk remains shared across LLM first token, TTS first audio, and browser playback continuity.

## Recommended Next WP

Recommended next WP:

`WP-JOI-OPC-COSYVOICE3-STREAMING-SERVICE-BRINGUP-01`

Scope for that WP should be service-side only first:

1. inspect or extend the OPC CosyVoice3 service to expose a bounded streaming / bi-streaming endpoint;
2. prove endpoint metadata without changing JOI default route;
3. provide a small non-production probe client that can measure first byte, first playable chunk, chunk cadence, and final completion;
4. stop before HIMO provider/browser production wiring.

Follow-up after service proof:

`WP-JOI-TTS-COSYVOICE3-STREAMING-VERTICAL-SLICE-01`

## Non-Goals Confirmed

This WP did not:

- start JOI runtime;
- run browser E2E;
- call `/recognize`;
- modify OPC service code or production config;
- restart or clean persistent tunnels;
- change provider routes, models, or interfaces;
- print secrets, `.env`, raw prompt, memory context, raw audio, PCM, base64, or blob data;
- stage, commit, or push.

## Source Notes

Official upstream source checked: [FunAudioLLM/CosyVoice](https://github.com/FunAudioLLM/CosyVoice).

The upstream source supports treating CosyVoice3 streaming as a real capability target. The current JOI classification is still deployment-specific: the reachable OPC service and HIMO/browser consumption path are artifact-only today.
