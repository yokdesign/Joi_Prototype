# Doc 121 — JOI Voice Micro-response Review Asset File Staging DEC / JOI 语音微回应评审资产文件暂存决策

Status: Accepted · DEC-107 · Option B selected for future-only file staging · Docs-only · No implementation
状态：已接受 · DEC-107 · 选择 Option B 作为未来文件暂存边界 · 仅文档 · 不实现

WP: `WP-VOICE-DUPLEX-10E-MICRO-RESPONSE-REVIEW-ASSET-FILE-STAGING-DEC`
Baseline: `93e3ee1 feat(voice): add micro-response review asset staging`
Execution side: Win11 Codex -> HIMO-KL-JOI
Date: 2026-06-05
Decision class: governance-only DEC · no audio file access
Canonical source: HIMO-KL-JOI `/home/agent/Joi_Prototype`

## 1. 摘要 / Summary

本 DEC 决定 micro-response review asset 的未来文件暂存边界。结论是选择 Option B：未来可以在独立 implementation WP 中，使用 operator-provided、dev-only、outside-Git 的文件暂存流程，把已治理、已 Owner 接受或明确保留的 review asset 放入本地开发缓存目录。

This DEC defines the future file-staging boundary for micro-response review assets. The decision is Option B: a future standalone implementation WP may use an operator-provided, dev-only, outside-Git file-staging process to place governed, Owner-accepted or explicitly retained review assets into a local development cache directory.

本 WP 不实现 file staging，不读取、不复制、不移动、不删除、不生成、不规范化任何音频文件，不访问 `/data/joi-voice-lab/**`，不触 OPC，不调用 CosyVoice / TTS / inference，不修改 endpoint、route、WebSocket、`public/**`、`src/**` 或 `tests/**`。

This WP implements no file staging, reads/copies/moves/deletes/generates/normalizes no audio files, accesses no `/data/joi-voice-lab/**` path, touches no OPC, calls no CosyVoice / TTS / inference path, and changes no endpoint, route, WebSocket, `public/**`, `src/**`, or `tests/**`.

未来允许的目标目录是 existing artifact route root 下的 dev-only cache：`artifacts/tts-audio/micro_response_dev/`。该目录位于 existing `/audio/tts-audio/` dumb byte transport 之下，且 `artifacts/` 已被 `.gitignore` 忽略，因此 future staged audio 仍必须 stay outside Git。

The future allowed destination is the dev-only cache under the existing artifact route root: `artifacts/tts-audio/micro_response_dev/`. This directory sits under the existing `/audio/tts-audio/` dumb byte transport, and `artifacts/` is already ignored by `.gitignore`, so future staged audio must remain outside Git.

## 2. Owner 与执行上下文 / Owner And Execution Context

Owner 要求本 WP 只创建 file staging DEC，不实现暂存、播放、UI、route 或 runtime 行为。HIMO-KL-JOI `/home/agent/Joi_Prototype` 仍是唯一工程真相源。

The Owner requested this WP to create only the file-staging DEC, without implementing staging, playback, UI, route, or runtime behavior. HIMO-KL-JOI `/home/agent/Joi_Prototype` remains the sole engineering source of truth.

工作前基线必须是 `93e3ee1`，该 commit 对应 10D / DEC-106 metadata-only review asset staging helper。preflight 确认 `HEAD` 与 `origin/main` 均为 `93e3ee1`，工作区只保留允许的 Walla WEM untracked report。

The required pre-work baseline is `93e3ee1`, the 10D / DEC-106 metadata-only review asset staging helper commit. Preflight confirmed both `HEAD` and `origin/main` at `93e3ee1`, with only the allowed Walla WEM untracked report in the working tree.

## 3. 背景 / Background

10A / DEC-105 选择了未来 dev-only、manual、asset-only playback 边界，但没有授权立即播放、runtime-triggered playback、client-visible event、OPC / TTS generation 或 Unity playback。

10A / DEC-105 selected a future dev-only, manual, asset-only playback boundary, but did not authorize immediate playback, runtime-triggered playback, client-visible events, OPC / TTS generation, or Unity playback.

10B 判断 existing `/audio/tts-audio/<sessionId>/<filename>` route 可条件复用为 dumb read-only byte transport，但 route 本身不是 micro-response governance layer。

10B found that the existing `/audio/tts-audio/<sessionId>/<filename>` route can be conditionally reused as dumb read-only byte transport, but the route itself is not the micro-response governance layer.

10C 新增 `src/voice/microResponseDevOnlyManualPlaybackAdapter.ts`，只构造 descriptor，不读取文件、不检查文件存在、不播放音频、不新增 endpoint/route/UI。

10C added `src/voice/microResponseDevOnlyManualPlaybackAdapter.ts`, which constructs descriptors only and does not read files, check file existence, play audio, or add endpoints/routes/UI.

10D / DEC-106 新增 metadata-only review asset staging helper。raw live registry entry 因含 OPC-local path 和 generation metadata 被拒绝；safe summary 只有在 explicit approved / Owner-accepted / retained / review-authorized evidence 同时存在时才可被判定为 `staged`。

10D / DEC-106 added a metadata-only review asset staging helper. Raw live registry entries are rejected because they contain OPC-local paths and generation metadata; safe summaries can be classified as `staged` only when explicit approved / Owner-accepted / retained / review-authorized evidence is present.

## 4. 当前状态 after 10D / Current State After 10D

当前系统已有三层非播放边界：10D metadata staging 判定、10C descriptor construction、existing `/audio/tts-audio/` static byte route。缺失的是文件是否可以、何时可以、从哪里可以、到哪里可以被放入 route root 的治理答案。

The current system has three non-playback boundaries: 10D metadata staging decisions, 10C descriptor construction, and the existing `/audio/tts-audio/` static byte route. What is missing is the governance answer for whether, when, from where, and to where a file may be placed under the route root.

当前没有 review audio file staging implementation，没有 dev cache population helper，没有 file copy/checksum/lifecycle policy，没有 UI playback，也没有 runtime playback。

There is currently no review audio file staging implementation, no dev-cache population helper, no file copy/checksum/lifecycle policy, no UI playback, and no runtime playback.

## 5. 问题陈述 / Problem Statement

问题不是“route 能不能服务一个 WAV”。existing route 已经能服务 root-contained `.wav` / `.mp3` / `.opus`。真正问题是：JOI 是否允许在未来把一个已治理 micro-response review file 放到 route root 下，以及如何避免 raw lab path、OPC output、TTS generation、Git binary 和 runtime playback 混入这个动作。

The problem is not whether the route can serve a WAV file. The existing route already serves root-contained `.wav` / `.mp3` / `.opus`. The real question is whether JOI may, in the future, place a governed micro-response review file under the route root, and how to keep raw lab paths, OPC outputs, TTS generation, Git binaries, and runtime playback out of that action.

如果没有本 DEC，未来 WP 可能直接从 registry `local_audio_path` 复制、从 `/data/joi-voice-lab/**` 取文件、重新调用 CosyVoice / TTS、把 WAV 提交进 Git，或把 file staging 当成 playback authorization。

Without this DEC, a future WP could directly copy from registry `local_audio_path`, fetch files from `/data/joi-voice-lab/**`, call CosyVoice / TTS again, commit WAV files into Git, or treat file staging as playback authorization.

## 6. 定义 / Definitions

Metadata staging 是 10D 的 internal decision：它只判断一个安全摘要是否具备 Owner review eligibility。它不处理文件、不创建 URL、不执行 playback。

Metadata staging is the 10D internal decision: it only determines whether a safe summary has Owner-review eligibility. It handles no files, creates no URLs, and performs no playback.

File staging 指未来由 operator/manual 流程把一个已授权、已保留、已校验的 review audio file 放入本地 dev-only cache，使 existing route 可以在未来 manual review UI 中读取该文件。

File staging means a future operator/manual process placing an authorized, retained, verified review audio file into a local dev-only cache so the existing route can read it for a future manual review UI.

Playback descriptor 是 10C adapter 产生的 sanitized URL descriptor，例如 `/audio/tts-audio/micro_response_dev/<registry_id>.wav`。descriptor 不是文件存在证明，也不是播放动作。

A playback descriptor is the sanitized URL descriptor produced by the 10C adapter, such as `/audio/tts-audio/micro_response_dev/<registry_id>.wav`. A descriptor is not proof that the file exists and is not a playback action.

Actual browser playback 指浏览器 audio element 或等价机制真正播放音频，使 Owner 可听见。10E 不授权该行为。

Actual browser playback means a browser audio element or equivalent mechanism actually plays audio and makes it audible to the Owner. 10E does not authorize that behavior.

Runtime playback 指 runtime 根据 turn state、scheduler、opportunity、policy 或 WebSocket/client flow 自动触发 micro-response audio。10E 明确不授权 runtime playback。

Runtime playback means the runtime automatically triggers micro-response audio based on turn state, scheduler, opportunity, policy, or WebSocket/client flow. 10E explicitly does not authorize runtime playback.

Retained artifact 指已有治理记录、MTR/hash/duration evidence、Owner accepted 或 explicitly retained 状态、未被 rejected/deferred/problem 标记、且由 operator 提供到安全本地 source location 的 review asset binary。Retained artifact 不等于 raw OPC output path。

A retained artifact is a review asset binary with governance records, MTR/hash/duration evidence, Owner-accepted or explicitly retained status, no rejected/deferred/problem marker, and operator-provided placement in a safe local source location. A retained artifact is not a raw OPC output path.

Owner accepted review asset 指 registry/MTR/Owner feedback 中明确为 Owner accepted、Owner retained 或 review-authorized 的候选，并且通过 10D safe summary 判定。problem assets such as `08c_r2_ack_zh_soft_002.wav` and `08c_r2_presence_zh_soft_002.wav` are excluded.

An Owner accepted review asset is a candidate explicitly marked Owner accepted, Owner retained, or review-authorized in registry/MTR/Owner feedback, and it must pass the 10D safe-summary decision. Problem assets such as `08c_r2_ack_zh_soft_002.wav` and `08c_r2_presence_zh_soft_002.wav` are excluded.

## 7. 证据检查 / Evidence Inspected

只读检查确认 `.gitignore` 已忽略 `artifacts/`，因此 `artifacts/tts-audio/micro_response_dev/` 可作为 future local dev-only cache 的 outside-Git destination。

The read-only inspection confirmed that `.gitignore` already ignores `artifacts/`, so `artifacts/tts-audio/micro_response_dev/` can serve as a future local dev-only cache destination outside Git.

`src/websocket/audioRoute.ts` 已定义 `/audio/tts-audio/` route，限制 `GET` / `HEAD`、safe session id、safe filename、extension allowlist 和 root containment。10E 不修改该 route。

`src/websocket/audioRoute.ts` already defines the `/audio/tts-audio/` route, limiting access to `GET` / `HEAD`, safe session ids, safe filenames, an extension allowlist, and root containment. 10E does not modify that route.

`src/websocket/server.ts` 当前将 audio route root 指向 `artifacts/tts-audio`。这支持 future destination policy，但不授权 10E 修改 server 或 route。

`src/websocket/server.ts` currently points the audio route root to `artifacts/tts-audio`. This supports the future destination policy, but does not authorize 10E to modify the server or route.

`src/voice/microResponseDevOnlyManualPlaybackAdapter.ts` 的 descriptor URL shape 已是 `/audio/tts-audio/micro_response_dev/<registry_id>.wav`。10E 认为该 URL shape 在 future 条件满足后可以作为 public descriptor URL。

`src/voice/microResponseDevOnlyManualPlaybackAdapter.ts` already uses the descriptor URL shape `/audio/tts-audio/micro_response_dev/<registry_id>.wav`. 10E considers that URL shape acceptable as a public descriptor URL after future conditions are satisfied.

`src/voice/microResponseReviewAssetStaging.ts` 已能阻止 raw live registry entry 直接进入 staged state。future file staging 必须复用或等价执行 10D 的 gating/evidence rule。

`src/voice/microResponseReviewAssetStaging.ts` already prevents raw live registry entries from directly entering the staged state. Future file staging must reuse or equivalently enforce the 10D gating/evidence rule.

## 8. 选项 / Options

### Option A — 暂不做 file staging / No File Staging Yet

Option A 保留 10C descriptor 与 10D metadata staging，不授权任何 future file staging implementation。它适用于 source/destination 证据不足时。

Option A keeps the 10C descriptor and 10D metadata staging only, authorizing no future file-staging implementation. It is appropriate when source/destination evidence is insufficient.

Option A 未被选为主路线，因为 repo evidence 已证明一个 outside-Git destination exists：`artifacts/tts-audio/micro_response_dev/` under ignored `artifacts/`，并且 existing route can serve it without route changes。

Option A is not selected as the main route because repo evidence proves an outside-Git destination exists: `artifacts/tts-audio/micro_response_dev/` under ignored `artifacts/`, and the existing route can serve it without route changes.

### Option B — Operator-provided dev-only file staging outside Git

Option B 允许未来 implementation WP 在强 gate 与 manual/operator context 下，把 operator-provided retained review asset 暂存到 `artifacts/tts-audio/micro_response_dev/`。该流程不访问 OPC，不访问 `/data/joi-voice-lab/**`，不调用 TTS/inference，不提交 audio binary。

Option B allows a future implementation WP, under strong gates and manual/operator context, to stage an operator-provided retained review asset into `artifacts/tts-audio/micro_response_dev/`. The process accesses no OPC, no `/data/joi-voice-lab/**`, calls no TTS/inference, and commits no audio binary.

Option B 被选择。它最小地回答“文件可放在哪里”，并保持 route dumb/static、10C descriptor-only、10D metadata-only、future UI/playback separate。

Option B is selected. It minimally answers “where the file may live,” while keeping the route dumb/static, 10C descriptor-only, 10D metadata-only, and future UI/playback separate.

### Option C — 从 existing safe artifact store 暂存 / Stage From An Existing Safe Artifact Store

Option C 允许未来从已证明安全、非 OPC、非 raw model output、已有 retention/hash evidence 的 artifact store 暂存。它需要 strict source allowlist，不暴露 raw path。

Option C would allow future staging from an artifact store proven safe, non-OPC, not raw model output, and carrying retention/hash evidence. It requires a strict source allowlist and must expose no raw path.

Option C 作为 future fallback 保留，但 10E 不选择它作为默认路线，因为当前可证明的 repo-local destination 更清楚，而 safe external artifact store 尚未被本 WP 证明。

Option C remains a future fallback, but 10E does not select it as the default route because the currently proven repo-local destination is clearer and no safe external artifact store was proven in this WP.

### Option D — 把 review audio assets 提交进 Git / Commit Review Audio Assets Into Git

Option D 被拒绝。它违反 no audio/model/binary in Git，并会让 review asset lifecycle 与 repo history 绑定。

Option D is rejected. It violates no audio/model/binary in Git and would bind review asset lifecycle to repository history.

### Option E — 直接从 `/data/joi-voice-lab/**` 或 OPC output 暂存 / Stage Directly From `/data/joi-voice-lab/**` Or OPC Output

Option E 被拒绝。它跨越 raw lab/vendor path boundary，并会把 registry evidence path 当作 implementation source path。

Option E is rejected. It crosses the raw lab/vendor path boundary and would treat registry evidence paths as implementation source paths.

### Option F — 通过 OPC / CosyVoice / TTS 生成 fresh audio / Generate Fresh Audio Through OPC / CosyVoice / TTS

Option F 被拒绝。10E 不授权 inference、TTS generation、vendor/model calls、new asset generation 或 reroll。

Option F is rejected. 10E authorizes no inference, TTS generation, vendor/model calls, new asset generation, or reroll work.

### Option G — Runtime-triggered file staging

Option G 被拒绝。file staging must remain manual/operator-driven and dev-only; runtime-triggered staging would cross scheduler/runtime/client behavior boundaries.

Option G is rejected. File staging must remain manual/operator-driven and dev-only; runtime-triggered staging would cross scheduler/runtime/client behavior boundaries.

## 9. 选择结论 / Selected Option

选择 Option B：future-only operator-provided dev-only file staging outside Git。10E 只做 DEC，不授权本 WP 实现。

Selected Option B: future-only operator-provided dev-only file staging outside Git. 10E is DEC-only and does not authorize implementation in this WP.

file staging 在未来允许，但只允许在独立 implementation WP 中，在所有 gates、source/destination policy、operator/manual proof、no-binary guard、path traversal/symlink guard 与 validation pass 后执行。

File staging is allowed in the future, but only inside a separate implementation WP after all gates, source/destination policy, operator/manual proof, no-binary guard, path traversal/symlink guard, and validation requirements pass.

## 10. 决策理由 / Decision Rationale

Option B 兼容 10B route-fit：existing route 继续只是 dumb byte transport，file staging policy 不塞进 route implementation。

Option B is compatible with the 10B route-fit plan: the existing route remains dumb byte transport, and file-staging policy is not embedded in route implementation.

Option B 兼容 10C：descriptor URL shape 保持不变，future implementation 只需保证 destination file 与 descriptor mapping 一致。

Option B is compatible with 10C: the descriptor URL shape remains unchanged, and future implementation only needs to ensure that the destination file matches the descriptor mapping.

Option B 兼容 10D：只有通过 metadata staging helper 的 safe summary 才能进入 file staging candidate set；raw registry entry 不可直接作为 copy input。

Option B is compatible with 10D: only a safe summary that passes the metadata staging helper may enter the file-staging candidate set; raw registry entries cannot be used directly as copy input.

Option B 保持 Git clean：`artifacts/` already ignored，future staged audio remains local/operator-owned and outside canonical Git history。

Option B keeps Git clean: `artifacts/` is already ignored, so future staged audio remains local/operator-owned and outside canonical Git history.

## 11. Future allowed file-staging boundary / 未来允许文件暂存边界

未来实现可以在 `JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true` 开启时，由 operator/manual command 或明确手动流程把一个 retained review asset 放入 `artifacts/tts-audio/micro_response_dev/<registry_id>.wav`。

A future implementation may, when `JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true` is enabled, use an operator/manual command or explicit manual process to place one retained review asset at `artifacts/tts-audio/micro_response_dev/<registry_id>.wav`.

该 implementation 必须同时要求 `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true`，并在产生 descriptor 时要求 `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` 与 `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`。`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` 不得用于 dev-only file staging。

That implementation must also require `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true`, and when producing descriptors it must require `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` and `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`. `JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` must not be used for dev-only file staging.

## 12. Future forbidden file-staging boundary / 未来禁止文件暂存边界

未来实现不得从 `/data/joi-voice-lab/**`、OPC output path、registry `local_audio_path`、vendor/model output directory、raw model cache、real speech dataset、reference audio、prompt voice 或 unverified binary source 暂存。

A future implementation must not stage from `/data/joi-voice-lab/**`, OPC output paths, registry `local_audio_path`, vendor/model output directories, raw model caches, real speech datasets, reference audio, prompt voices, or unverified binary sources.

未来实现不得调用 CosyVoice、TTS provider、OPC service、inference endpoint、model runtime 或 audio generation route。file staging is transfer of an already retained artifact, not generation。

A future implementation must not call CosyVoice, TTS providers, OPC services, inference endpoints, model runtimes, or audio-generation routes. File staging is transfer of an already retained artifact, not generation.

## 13. Source policy / 来源策略

future source 必须是 operator-provided retained review asset。operator 必须提供 source file through a safe local intake location that is outside Git, outside `/data/joi-voice-lab/**`, not an OPC output path, and not a raw registry path。

The future source must be an operator-provided retained review asset. The operator must provide the source file through a safe local intake location that is outside Git, outside `/data/joi-voice-lab/**`, not an OPC output path, and not a raw registry path.

future implementation 必须验证 registry id、Owner accepted/retained/review-authorized evidence、expected sha256/duration/sample-rate metadata、extension allowlist 与 safe source path。unknown asset id 或 unsafe metadata 必须拒绝。

The future implementation must verify registry id, Owner accepted/retained/review-authorized evidence, expected sha256/duration/sample-rate metadata, extension allowlist, and safe source path. Unknown asset ids or unsafe metadata must be rejected.

## 14. Destination policy / 目标策略

future destination 只能是 repo-local ignored artifact cache：`artifacts/tts-audio/micro_response_dev/`。该路径被 existing route 服务，但文件本身不进入 Git。

The future destination may only be the repo-local ignored artifact cache: `artifacts/tts-audio/micro_response_dev/`. This path is served by the existing route, but the files themselves do not enter Git.

future implementation 必须创建目录时保持 local-only，不得修改 `.gitignore`、route root、server config、endpoint、WebSocket、public UI 或 provider code，除非另有 DEC 明确授权。

When creating directories, a future implementation must keep them local-only and must not change `.gitignore`, route roots, server config, endpoints, WebSocket, public UI, or provider code unless separately authorized by another DEC.

## 15. Filename / registry-id mapping policy / 文件名与 registry id 映射策略

future staged filename 必须从 stable registry id 派生，默认为 `<registry_id>.wav`。registry id 必须通过 safe filename validation，只允许稳定的字母、数字、下划线、短横线与允许 extension。

Future staged filenames must derive from stable registry ids, defaulting to `<registry_id>.wav`. Registry ids must pass safe filename validation, allowing only stable letters, digits, underscores, hyphens, and the allowed extension.

future implementation 必须阻止 path traversal、absolute path、protocol injection、encoded slash、symlink escape、extension spoofing 与 filename override。operator 不能提供 arbitrary destination filename。

The future implementation must block path traversal, absolute paths, protocol injection, encoded slashes, symlink escape, extension spoofing, and filename overrides. The operator must not provide arbitrary destination filenames.

## 16. Route / descriptor policy / Route 与 descriptor 策略

`/audio/tts-audio/micro_response_dev/<registry_id>.wav` 是 future public descriptor URL 的可接受形状，但只有在文件已通过 future file staging、10D metadata staging、10C descriptor gates 与 manual review context 后才可暴露。

`/audio/tts-audio/micro_response_dev/<registry_id>.wav` is an acceptable future public descriptor URL shape, but it may be exposed only after future file staging, 10D metadata staging, 10C descriptor gates, and manual review context all pass.

public descriptor 不得包含 raw source path、operator intake path、registry `local_audio_path`、`/data/joi-voice-lab/**`、OPC path、hash full evidence path、provider payload 或 session payload。

Public descriptors must not contain raw source paths, operator intake paths, registry `local_audio_path`, `/data/joi-voice-lab/**`, OPC paths, full hash evidence paths, provider payloads, or session payloads.

file staging 本身不需要 endpoint / route changes，不需要 WebSocket schema changes，不需要 public UI changes，也不需要 frozen exception。若 future implementation 发现必须改这些面，必须 HARD STOP 并进入新 DEC。

File staging itself requires no endpoint / route changes, no WebSocket schema changes, no public UI changes, and no frozen exception. If a future implementation finds that any of those surfaces must change, it must hard stop and enter a new DEC.

## 17. Gate policy / Gate 策略

future file staging 必须新增或使用 `JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true`，默认关闭，literal `"true"` only。

Future file staging must add or use `JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED=true`, disabled by default and literal `"true"` only.

future file staging 还必须要求 `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true`。如果 future implementation 同时产生 playback descriptor，则还必须要求 `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` 与 `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`。

Future file staging must also require `JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED=true`. If a future implementation also produces a playback descriptor, it must additionally require `JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED=true` and `JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED=true`.

`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` 仍保留给未来 runtime playback DEC，不能被 10E 或 future dev-only file staging 使用。

`JOI_MICRO_RESPONSE_PLAYBACK_ENABLED=true` remains reserved for a future runtime playback DEC and must not be used by 10E or future dev-only file staging.

## 18. Operator/manual policy / Operator 与手动策略

future file staging 必须由 operator/manual action 触发，不能由 runtime turn、scheduler、provider、Debug Snapshot request、WebSocket message、browser load 或 Unity event 自动触发。

Future file staging must be triggered by operator/manual action, not by runtime turns, schedulers, providers, Debug Snapshot requests, WebSocket messages, browser load, or Unity events.

operator action 必须显式指定 registry id，并由 implementation 根据 registry id 派生 destination filename。operator 不能绕过 registry id、Owner evidence 或 staging helper。

The operator action must explicitly specify a registry id, and the implementation must derive the destination filename from that registry id. The operator must not bypass registry id, Owner evidence, or the staging helper.

## 19. Git / binary policy / Git 与 binary 策略

staged files 必须 stay outside Git。future implementation 必须证明 `git status --short` 不出现 staged audio/model/binary，且 staged diff 不包含 `.wav`、`.mp3`、`.flac`、`.ogg`、`.m4a`、`.pt`、`.pth`、`.onnx`、`.safetensors` 或 `.bin`。

Staged files must stay outside Git. A future implementation must prove that `git status --short` does not contain staged audio/model/binary files and that the staged diff contains no `.wav`, `.mp3`, `.flac`, `.ogg`, `.m4a`, `.pt`, `.pth`, `.onnx`, `.safetensors`, or `.bin` files.

future implementation 可以提交 code/tests/docs that implement policy, but it must not commit review audio assets or generated binary artifacts.

A future implementation may commit code/tests/docs that implement the policy, but must not commit review audio assets or generated binary artifacts.

## 20. OPC / TTS / inference policy / OPC、TTS 与 inference 策略

future file staging 不得触 OPC，不得访问 `/data/joi-voice-lab/**`，不得调用 CosyVoice / TTS / inference，不得下载模型，不得生成或 reroll audio。

Future file staging must not touch OPC, must not access `/data/joi-voice-lab/**`, must not call CosyVoice / TTS / inference, must not download models, and must not generate or reroll audio.

如果 future work 需要重新生成或补齐 asset，必须启动独立 asset-generation WP，并继续遵守 no real speech、no reference audio、no prompt_wav、no voice clone / adaptation / fine-tune 边界。

If future work needs to regenerate or add assets, it must start a separate asset-generation WP and continue to obey no real speech, no reference audio, no prompt_wav, and no voice clone / adaptation / fine-tune boundaries.

## 21. Endpoint / WebSocket / public UI policy / Endpoint、WebSocket 与 public UI 策略

file staging 不需要 endpoint / route changes。existing `/audio/tts-audio/` route remains unchanged and continues to be dumb byte transport。

File staging requires no endpoint / route changes. The existing `/audio/tts-audio/` route remains unchanged and continues to be dumb byte transport.

file staging 不需要 WebSocket schema/message changes，不修改 `ClientMessage` / `ServerMessage`，不修改 `SessionRecord` / `session.payload`，不修改 `DuplexOrchestrator`。

File staging requires no WebSocket schema/message changes, changes no `ClientMessage` / `ServerMessage`, changes no `SessionRecord` / `session.payload`, and changes no `DuplexOrchestrator`.

file staging 不需要 public UI changes。future manual review UI 或 browser playback 必须另起 DEC / implementation WP。

File staging requires no public UI changes. Future manual review UI or browser playback must start through a separate DEC / implementation WP.

## 22. Privacy / raw path policy / 隐私与 raw path 策略

raw source path 必须只存在于 local operator process 中，不得进入 descriptor、WebSocket payload、Debug Console DOM、registry public summary、MTR excerpt、client-visible JSON 或 committed docs。

Raw source paths may exist only inside the local operator process; they must not enter descriptors, WebSocket payloads, Debug Console DOM, registry public summaries, MTR excerpts, client-visible JSON, or committed docs.

future implementation 的 logs 必须避免 raw source path、raw transcript、audio bytes、provider payload、session payload、ClientMessage、ServerMessage 或 `/data/joi-voice-lab/**`。如需报告，只能报告 safe registry id、safe destination descriptor、sha256 prefix 或 pass/fail status。

Future implementation logs must avoid raw source paths, raw transcripts, audio bytes, provider payloads, session payloads, ClientMessage, ServerMessage, or `/data/joi-voice-lab/**`. If reporting is needed, report only safe registry ids, safe destination descriptors, sha256 prefixes, or pass/fail status.

## 23. Future implementation test requirements / 未来实现测试要求

future implementation 必须测试 default-off、file-staging gate required、dev-only gate required、client-visible audio gate required when descriptor is produced、operator/manual context required、known/approved/Owner-accepted/retained/review-authorized registry evidence required。

Future implementation must test default-off behavior, file-staging gate requirement, dev-only gate requirement, client-visible audio gate requirement when descriptors are produced, operator/manual context requirement, and known/approved/Owner-accepted/retained/review-authorized registry evidence requirement.

future implementation 必须测试 unknown asset rejection、unsafe metadata rejection、raw live registry entry rejection、raw path redaction、safe filename mapping、path traversal/protocol injection/symlink escape block、extension allowlist、checksum mismatch block 与 no Git binary guard。

Future implementation must test unknown asset rejection, unsafe metadata rejection, raw live registry entry rejection, raw path redaction, safe filename mapping, path traversal/protocol injection/symlink escape blocking, extension allowlist, checksum mismatch blocking, and no-Git-binary guard.

future implementation 必须测试 existing 10C adapter behavior unchanged、existing 10D metadata staging behavior unchanged、existing audio route unchanged、no endpoint/WebSocket/public/provider/runtime contract drift。

Future implementation must test that existing 10C adapter behavior remains unchanged, existing 10D metadata staging behavior remains unchanged, the existing audio route remains unchanged, and no endpoint/WebSocket/public/provider/runtime contract drift occurs.

## 24. Acceptance Criteria / 验收标准

本 DEC 的验收标准是：Doc121 与 DEC-107 落地；选择 Option B；明确 file staging 与 metadata staging、10C descriptor、browser playback、runtime playback 的区别；定义 future source/destination/filename/gate/operator/Git/OPC/privacy/test policy；并确认本 WP 不实现 file staging 或 audio handling。

The acceptance criteria for this DEC are: Doc121 and DEC-107 land; Option B is selected; the differences among file staging, metadata staging, 10C descriptors, browser playback, and runtime playback are explicit; future source/destination/filename/gate/operator/Git/OPC/privacy/test policies are defined; and this WP implements no file staging or audio handling.

验收还要求 `npm run docs:check-bilingual` clean、`Docs/DOC_MANIFEST.json` parse pass、`git diff --check` pass、`git diff --cached --check` pass after staging、`npm run after:verify` pass，并且 forbidden surface / audio-model-binary guards 均通过。

Acceptance also requires `npm run docs:check-bilingual` clean, `Docs/DOC_MANIFEST.json` parse pass, `git diff --check` pass, `git diff --cached --check` pass after staging, `npm run after:verify` pass, and passing forbidden-surface plus audio/model/binary guards.

## 25. Future validation requirements / 未来验证要求

future implementation 必须运行 targeted tests、full unit tests、`npm run build`、`npm run after:verify`、`git diff --check`、`git diff --cached --check`、manifest parse if docs change、staged audio/model/binary guard、forbidden implementation surface guard 与 Walla WEM untouched check。

Future implementation must run targeted tests, full unit tests, `npm run build`, `npm run after:verify`, `git diff --check`, `git diff --cached --check`, manifest parse if docs change, staged audio/model/binary guard, forbidden implementation surface guard, and Walla WEM untouched check.

future implementation 还必须手动检查 redline term scan。DEC / tests 可合法包含 redline words, but implementation code must not introduce OPC/TTS/inference/runtime playback behavior.

Future implementation must also manually inspect redline-term scans. DEC / tests may legitimately contain redline words, but implementation code must not introduce OPC/TTS/inference/runtime playback behavior.

## 26. Hard stop conditions / HARD STOP 条件

future implementation 必须 HARD STOP if it needs `/data/joi-voice-lab/**`, OPC, CosyVoice, TTS, inference, audio generation, endpoint/route changes, WebSocket schema changes, public UI changes, runtime-triggered behavior, Unity-facing behavior, raw path exposure, Git audio binary, or Walla WEM access。

Future implementation must hard stop if it needs `/data/joi-voice-lab/**`, OPC, CosyVoice, TTS, inference, audio generation, endpoint/route changes, WebSocket schema changes, public UI changes, runtime-triggered behavior, Unity-facing behavior, raw path exposure, Git audio binaries, or Walla WEM access.

future implementation 还必须在 source/destination evidence 无法证明安全、checksum/duration evidence 无法验证、path traversal/symlink escape 无法阻断，或 10C/10D behavior 需要改变时 HARD STOP。

future implementation must also hard stop if source/destination evidence cannot be proven safe, if checksum/duration evidence cannot be verified, if path traversal/symlink escape cannot be blocked, or if 10C/10D behavior would need to change.

## 27. Redlines / 红线

本 WP 是 docs-only，不实现 file staging，不复制/读取/移动/删除/生成/规范化 audio，不访问 `/data/joi-voice-lab/**`，不触 OPC，不调用 CosyVoice / TTS / inference。

This WP is docs-only; it implements no file staging, copies/reads/moves/deletes/generates/normalizes no audio, accesses no `/data/joi-voice-lab/**`, touches no OPC, and calls no CosyVoice / TTS / inference path.

本 WP 不修改 `src/**`、`tests/**`、`public/**`、endpoint/route、existing `/audio/tts-audio/` route、WebSocket schema/message contracts、`ClientMessage` / `ServerMessage`、`SessionRecord` / `session.payload`、`DuplexOrchestrator`、provider interface、`CosyVoiceTtsProvider`、Unity-facing code、package files 或 frozen exception ledger。

This WP changes no `src/**`, `tests/**`, `public/**`, endpoints/routes, existing `/audio/tts-audio/` route, WebSocket schema/message contracts, `ClientMessage` / `ServerMessage`, `SessionRecord` / `session.payload`, `DuplexOrchestrator`, provider interfaces, `CosyVoiceTtsProvider`, Unity-facing code, package files, or frozen exception ledger.

本 WP 不提交 audio/model/binary，不触 Walla WEM，不直接编辑 Google Drive mirror，不发 roadshow signal，不重启 HIMO 8891。

This WP commits no audio/model/binary, touches no Walla WEM, does not directly edit the Google Drive mirror, sends no roadshow signal, and does not restart HIMO 8891.

## 28. Next recommended WP / 下一推荐 WP

下一推荐 WP 是 `WP-VOICE-DUPLEX-10F-MICRO-RESPONSE-REVIEW-ASSET-FILE-STAGING-IMPLEMENT`，但只有在 Owner 明确授权 implementation 时启动。该 WP 应实现 default-off / operator-manual / outside-Git file staging helper and tests only，不实现 UI playback。

The next recommended WP is `WP-VOICE-DUPLEX-10F-MICRO-RESPONSE-REVIEW-ASSET-FILE-STAGING-IMPLEMENT`, but only after explicit Owner implementation authorization. That WP should implement only a default-off / operator-manual / outside-Git file-staging helper and tests, not UI playback.

如果 Owner 想先审查 UI，则另起 `WP-VOICE-DUPLEX-10F-MICRO-RESPONSE-DEV-ONLY-MANUAL-REVIEW-UI-DEC`。UI WP 不得自动播放，不得新增 endpoint/schema，并必须依赖 10C descriptor、10D metadata staging 与 10E file-staging policy。

If the Owner wants to review UI first, start `WP-VOICE-DUPLEX-10F-MICRO-RESPONSE-DEV-ONLY-MANUAL-REVIEW-UI-DEC` instead. The UI WP must not autoplay, must not add endpoints/schemas, and must depend on the 10C descriptor, 10D metadata staging, and 10E file-staging policy.

## 29. References / 参考

- `Docs/118_JOI_Voice_Micro_Response_Playback_Client_Visible_Audio_DEC_zh.md` / `DEC-105`
- `Docs/119_JOI_Voice_Micro_Response_Dev_Only_Manual_Playback_Route_Fit_Plan_zh.md`
- `Docs/120_JOI_Voice_Micro_Response_Review_Asset_Staging_DEC_zh.md` / `DEC-106`
- `src/voice/microResponseDevOnlyManualPlaybackAdapter.ts`
- `src/voice/microResponseReviewAssetStaging.ts`
- `src/websocket/audioRoute.ts`
- `.gitignore`
