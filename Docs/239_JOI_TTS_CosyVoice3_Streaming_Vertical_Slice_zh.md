# JOI TTS CosyVoice3 Streaming Vertical Slice
# JOI TTS CosyVoice3 流式垂直切片

Document ID: 239
Status: REVIEW READY / NO_COMMIT
WP: WP-JOI-TTS-COSYVOICE3-STREAMING-VERTICAL-SLICE-01
Execution side: Win11 / Cursor / Codex -> Remote SSH -> HIMO-KL-JOI -> bounded OPC temporary sidecar probe
Repo: `/home/agent/Joi_Prototype`
Baseline: `742a85d6330726c8892c1a9d984757a042b242eb`
Date: 2026-06-26

## 1. Status

Primary classification:

`COSYVOICE3_STREAMING_VERTICAL_SLICE_ADAPTER_WORKS_DEFAULT_OFF`

中文结论：在 Doc 238 证明 OPC 临时 streaming sidecar 可以输出 complete-WAV chunk 之后，本 WP 在 HIMO provider 层新增了一个 default-off streaming consumer adapter。它可以通过实验 gate 读取 HTTP chunked `JOI-CHUNK ... wav` frame，按 chunk 写入 segment artifact，并在完整响应结束后写出 final merged artifact 以兼容现有播放/证据路径。

This is still not a production route. The accepted artifact `/synthesize` route remains the default and fallback path.

Non-change status:

- production TTS route unchanged;
- provider interface unchanged;
- providerFactory default behavior unchanged;
- existing artifact `/synthesize` route preserved;
- no ASR route/model change;
- no LLM route/model change;
- no browser E2E in this WP;
- no `/recognize` call;
- no `.env` or secret touch;
- no package install or model download;
- no persistent HIMO -> OPC tunnel lifecycle action;
- no raw prompt, raw memory, provider body, raw audio, PCM, base64, or blob export;
- allowed Walla WEM report remained unread and untouched.

## 2. Gate And Runtime Shape

The new path is enabled only when both pieces are present:

- `JOI_COSYVOICE3_STREAMING_VERTICAL_SLICE_V0=true` or `1`;
- `JOI_COSYVOICE3_STREAMING_TTS_URL=http://127.0.0.1:18898/stream_synthesize` or another explicitly authorized local streaming URL.

When disabled, the provider uses the existing artifact path. When enabled but the streaming endpoint fails or sends an unknown frame format, the provider records bounded fallback metadata and returns through the existing artifact route.

Provider mode labels:

| Mode | Meaning |
| --- | --- |
| `cosyvoice3_artifact_wav` | current final artifact route |
| `cosyvoice3_segment_artifact_wav` | existing segment-artifact vertical slice |
| `cosyvoice3_http_chunked_wav` | new default-off complete-WAV chunk consumer |

## 3. Temporary Protocol Consumed

The adapter consumes the Doc 238 temporary sidecar protocol:

```text
JOI-CHUNK <index> <byteLength> wav

<complete WAV bytes>
JOI-END <count>

```

Each chunk is treated as a complete WAV. The adapter does not print audio bytes. It copies frame bytes into an owned `Uint8Array`, writes the segment artifact, emits bounded chunk diagnostics, then writes a final merged WAV artifact for compatibility after stream completion.

## 4. Implementation Surface

Files changed in this WP:

- `src/providers/cosyVoiceTtsProvider.ts` — default-off HTTP chunked WAV adapter, frame parser, segment/final artifact writing, bounded fallback diagnostics;
- `src/providers/providerFactory.ts` — passes the new env-gated streaming flag and URL into the existing provider config without changing defaults;
- `src/orchestrator/duplexOrchestrator.ts` — carries bounded streaming timing/evidence fields into existing responseTiming diagnostics;
- `public/debug-console-owner-continuous-voice.js` — preserves the new bounded responseTiming fields in Owner Continuous export;
- `scripts/debug/analyzeOwnerVoiceLatencyExport.mjs` — normalizes CosyVoice3 streaming mode and warns on missing first chunk, fallback, unknown format, or missing playback truth;
- `tests/providers/cosyVoiceTtsProvider.test.ts` — covers default-off behavior, successful chunk consumption, and fallback on unknown format;
- `tests/scripts/analyzeOwnerVoiceLatencyExport.test.ts` — covers analyzer normalization and warnings.

## 5. Bounded Smoke Evidence

Smoke root:

`/tmp/joi-cosyvoice3-streaming-vertical-slice-smoke-20260625T193633Z`

Temporary runtime actions:

- OPC temporary sidecar pid: `43218`, stopped by this WP;
- HIMO temporary forward pid: `2855664`, stopped by this WP;
- HIMO `127.0.0.1:18898` listener after cleanup: none;
- OPC `127.0.0.1:8898` listener after cleanup: none;
- existing artifact service `127.0.0.1:18897` health after cleanup: OK.

An initial sidecar start with bare `python3` failed because that interpreter lacked `torch`. The successful run used the existing OPC voice environment interpreter and offline flags. This did not install packages or download models.

Final passing provider probes:

| Probe | Text class | Provider mode | Segment artifacts | TTS chunks | First byte | First playable | Full artifact ready | First playable before full response | Artifact route used | Fallback |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| 1 | fixed public short probe | `cosyvoice3_http_chunked_wav` | 1 | 1 | `1973ms` | `2153ms` | `2154ms` | yes | no | no |
| 2 | fixed public short probe | `cosyvoice3_http_chunked_wav` | 2 | 2 | `2328ms` | `2505ms` | `3752ms` | yes | no | no |

Evidence files:

- `/tmp/joi-cosyvoice3-streaming-vertical-slice-smoke-20260625T193633Z/provider-streaming-smoke-rerun.json`
- `/tmp/joi-cosyvoice3-streaming-vertical-slice-smoke-20260625T193633Z/provider-streaming-smoke-rerun-turn-002.json`

The passing smoke did not call `/recognize`. The passing streaming path did not use the artifact route. During development, one pre-fix parser attempt fell back to the artifact route because the consumer did not yet accept the sidecar `JOI-END` footer; the parser was fixed before final evidence.

## 6. Bounded Evidence Fields

The provider/orchestrator/debug export path may now include the following bounded fields when the new gate is active:

- `providerMode` / `ttsProviderMode`;
- `cosyVoice3StreamingVerticalSliceEnabled`;
- `cosyVoice3StreamingUrlConfigured`;
- `ttsFirstByteAt`;
- `ttsFirstChunkAt`;
- `ttsFirstPlayableAt`;
- `streamResponseCompletedAt`;
- `ttsRequestToFirstByteMs`;
- `ttsRequestToFirstPlayableMs`;
- `firstPlayableBeforeFullResponse`;
- `chunkFormatClass`;
- `chunkSizeClasses`;
- `playbackUnderrunCount`;
- `segmentQueueGapMs`;
- `artifactRouteUsed`;
- `cosyVoice3StreamingFallbackUsed`;
- `cosyVoice3StreamingFallbackReason`;
- `cosyVoice3StreamingErrorClass`.

These fields are timing/classes/counts only. They do not expose raw text payloads, prompts, provider request bodies, memory context, audio bytes, PCM, base64, or blobs.

## 7. Validation Snapshot

Validation already completed before this review package:

- `npm run build` passed;
- `npx vitest run tests/providers/cosyVoiceTtsProvider.test.ts` passed (`14` tests);
- `npx vitest run tests/scripts/analyzeOwnerVoiceLatencyExport.test.ts` passed (`32` tests);
- combined provider/analyzer targeted run passed (`46` tests);
- debug console targeted tests passed (`511` tests);
- `npx vitest run tests/providers/providerFactory.test.ts` passed (`28` tests).

Final WP validation should still run `git diff --check`, manifest JSON validation, `npm run build`, the targeted suites, the SenseVoice provider test if present, and `npm run after:verify` before landing authorization.

## 8. Risks And Non-Claims

Known risks:

- complete-WAV chunk streaming is still a vertical slice, not a final low-level audio transport;
- first playable timing on short probes is still around `2.1-2.5s`, so product-grade TTFA is not solved;
- browser queueing and Owner audible UX were not tested in this WP;
- continuation gap reduction still needs browser playback truth and E2E evidence;
- CosyVoice3 voice quality, prosody, and mechanical noise remain separate workstreams;
- the OPC sidecar is temporary and not supervised as a production service.

Non-claims:

- this does not make streaming the default;
- this does not replace the artifact route;
- this does not change provider interfaces;
- this does not prove product-grade full duplex;
- this does not prove Owner UX pass;
- this does not authorize persistent OPC service deployment.

## 9. Recommendation

Recommended next WP after review/landing:

`WP-JOI-COSYVOICE3-STREAMING-BROWSER-QUEUE-E2E-SMOKE-01`

Goal: run a browser/Owner Continuous E2E smoke with the new default-off streaming gate and prove whether first playable audio reaches the browser earlier without replay, gaps, or unsafe speech. If de-dup works but the continuation pause remains too long, continue with:

`WP-JOI-TTS-COSYVOICE3-STREAMING-PLAYBACK-GAP-REDUCTION-01`

Keep the low-TTFA second-provider spike as a parallel fallback if CosyVoice3 chunk cadence or quality remains insufficient.

## 10. Final Boundary

This WP is REVIEW READY / NO_COMMIT until Owner separately authorizes exact-file staging, commit, and push. The current dirty tree is the implementation/doc review package plus the allowed Walla WEM untracked exception.
