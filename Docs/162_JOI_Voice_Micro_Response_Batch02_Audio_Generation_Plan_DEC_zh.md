# Doc 162 — JOI 语音 Micro-Response Batch 02 音频生成计划 DEC（DEC-123）

# Doc 162 — JOI Voice Micro-Response Batch 02 Audio Generation Plan DEC (DEC-123)

> 文档类型：决策（DEC-123）。docs-only / DEC-only：只决定「未来如何把 17 条文本接受候选生成为音频」，本 WP 不生成任何音频。
> Document type: Decision (DEC-123). docs-only / DEC-only: it only decides "how the 17 text-accepted candidates may be generated into audio in the future"; this WP generates no audio.

---

## 1. 标题 / Title

`WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-GENERATION-PLAN-DEC`（DEC-123）。为 `Docs/161` 文本接受的 17 条 Batch 02 micro-response 候选制定音频生成计划与授权边界。

`WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-GENERATION-PLAN-DEC` (DEC-123). Establishes the audio-generation plan and authorization boundary for the 17 Batch 02 micro-response candidates that `Docs/161` accepted at the text level.

This is a docs-only DEC.

这是一份 docs-only DEC。

---

## 2. 状态 / Status

ACCEPTED（决策已定，待未来 implement WP 执行）。本 DEC 选定 Option B，并对浏览器兼容(Option F)做 defer 处理；不执行生成。

ACCEPTED (decision settled, to be executed by a future implement WP). This DEC selects Option B and defers the browser-compatibility handling (Option F); it executes no generation.

This does not generate audio. This does not call OPC / CosyVoice / TTS. This does not mutate registry metadata. This does not enable runtime playback. This does not claim product readiness. This does not satisfy DEC-111. Batch 02 text acceptance is not audio acceptance. No audio/model/binary was committed to Git.

这不生成音频。这不调用 OPC / CosyVoice / TTS。这不改动 registry 元数据。这不启用运行时播放。这不声明产品就绪。这不满足 DEC-111。Batch 02 文本接受不是音频接受。没有音频/模型/二进制被提交进 Git。

---

## 3. 执行上下文 / Execution context

执行侧：Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI；repo `/home/agent/Joi_Prototype`。docs / metadata only；不访问 OPC / `/data/joi-voice-lab/**`；不读写音频/模型/二进制；不重启 HIMO 8891；不发 roadshow 信号。

Execution side: Win11 Cursor / Opus 4.8 → Remote SSH → HIMO-KL-JOI; repo `/home/agent/Joi_Prototype`. Docs / metadata only; accesses no OPC / `/data/joi-voice-lab/**`; reads or writes no audio/model/binary; does not restart HIMO 8891; sends no roadshow signal.

---

## 4. 基线 / Baseline

`566ec19 docs(voice): record batch 02 owner text review`（= `origin/main`），对应 `WP-VOICE-MICRO-RESPONSE-BATCH02-OWNER-TEXT-REVIEW-RECORD` 与 `Docs/161`（17 条 `accepted_text`）。

`566ec19 docs(voice): record batch 02 owner text review` (= `origin/main`), corresponding to `WP-VOICE-MICRO-RESPONSE-BATCH02-OWNER-TEXT-REVIEW-RECORD` and `Docs/161` (17 `accepted_text`).

---

## 5. 问题陈述 / Problem statement

Batch 02 的 17 条候选已被 Owner 在文本/语气层接受（`Docs/161`），但它们尚不是音频资产、无 `audition_pass`、不在 registry 中作为运行时就绪资产。要让它们对 DEC-111 覆盖门有意义，必须先生成音频；但生成涉及引擎、声音一致性、输出格式、浏览器兼容、存储与证据等多项需要先行裁定的事项。本 DEC 解决「是否可生成、如何生成、由谁生成、产物去向、如何审听与提升」，而不执行生成。

The 17 Batch 02 candidates are accepted by the Owner at the text/tone level (`Docs/161`), but they are not yet audio assets, carry no `audition_pass`, and are not in the registry as runtime-ready assets. For them to count toward the DEC-111 coverage gate, audio must be generated first; but generation involves engine choice, voice consistency, output format, browser compatibility, storage, and evidence — all of which must be adjudicated up front. This DEC settles "whether generation may proceed, how, by whom, where outputs go, and how audition and promotion happen" without executing generation.

当前状态 / Current state：
- Batch 01：23 条真实资产已过 Owner 审听，registry 含 `audition_pass`，DEC-111 覆盖门仍未满足。
- Batch 01: 23 real assets passed Owner audition, the registry carries `audition_pass`, and the DEC-111 coverage gate is still not satisfied.
- Batch 02：17 条文本候选文本层接受，尚非音频资产、无 `audition_pass`、非 registry 运行时就绪。
- Batch 02: 17 text candidates accepted at text level, not yet audio assets, no `audition_pass`, not registry runtime-ready.
- 覆盖：若 Batch 02 未来完成生成 + Owner 审听 + registry 提升，总数可能从 23 升至 40；但在生成、Owner 审听、registry 提升与覆盖门重算完成前，DEC-111 仍不满足。
- Coverage: if Batch 02 later becomes generated + Owner-auditioned + registry-promoted, the total could move from 23 to 40; but DEC-111 remains unsatisfied until generation, Owner audition, registry promotion, and gate recalculation are complete.

---

## 6. 来源证据 / Source evidence

- `Docs/161` / `Docs/160`：17 条文本接受候选（candidate_id / category / candidate_text / intensity / length_tier / similarity_family / cooldown_family）。
- `Docs/161` / `Docs/160`: the 17 text-accepted candidates (candidate_id / category / candidate_text / intensity / length_tier / similarity_family / cooldown_family).
- `Docs/141`：canonical CosyVoice 服务 `joi-cosyvoice3-opc-a1` 常驻验真——绑 `127.0.0.1:8897`，引擎 `Fun-CosyVoice3-0.5B`，`/health=ready`，`sample_rate=24000`，canonical 参考音 `joi_canonical_ref_v1.wav`；真实 ASR→LLM→TTS 链端到端跑通并产出真实 CosyVoice WAV。
- `Docs/141`: canonical CosyVoice service `joi-cosyvoice3-opc-a1` verified resident — bound to `127.0.0.1:8897`, engine `Fun-CosyVoice3-0.5B`, `/health=ready`, `sample_rate=24000`, canonical reference voice `joi_canonical_ref_v1.wav`; the real ASR→LLM→TTS chain runs end-to-end and produces a real CosyVoice WAV.
- `Docs/153`：Batch 01 资产实测为 24 kHz mono IEEE-float WAV（`wav_float32`，RIFF/WAVE），证据字段含 `audio_sha256` / `bytes` / `sample rate` / `container`；已知风险：部分浏览器对 float WAV 支持有限，无声需用支持 float WAV 的本地播放器；受治理 staging helper 落 Git-ignored `artifacts/tts-audio/micro_response_dev/`，经只读 dev 路由 `GET /audio/tts-audio/micro_response_dev/<id>.wav` 双 gate 手动 audition。
- `Docs/153`: Batch 01 assets are measured as 24 kHz mono IEEE-float WAV (`wav_float32`, RIFF/WAVE), with evidence fields `audio_sha256` / `bytes` / `sample rate` / `container`; known risk: some browsers have limited float-WAV support and need a local float-WAV-capable player if silent; the governed staging helper lands files in the Git-ignored `artifacts/tts-audio/micro_response_dev/`, auditioned manually via the read-only dev route `GET /audio/tts-audio/micro_response_dev/<id>.wav` behind a dual gate.
- `Docs/156`（DEC-122）/ `Docs/157`：`audition_pass` 提升语义与「Owner 审听通过才可提升」的边界。
- `Docs/156` (DEC-122) / `Docs/157`: the `audition_pass` promotion semantics and the boundary that promotion requires a prior Owner audition pass.

---

## 7. 决策选项 / Decision options

- Option A — 暂不生成 Batch 02 音频。最稳妥，但阻塞覆盖推进；当生成证据 / 引擎路径不清时采用。
- Option A — Do not generate Batch 02 audio yet. Safest, but blocks coverage progress; use when generation evidence / engine path is unclear.
- Option B — 在未来 implement WP 中用 canonical CosyVoice3（OPC）生成 Batch 02 音频。文本取自 `Docs/161`/`Docs/160`，只生成 17 条接受候选，产物存 Git 之外，记 sha/bytes/sample-rate 证据，无运行时播放、无产品就绪。当前证据支持 canonical CosyVoice3 时首选。
- Option B — Generate Batch 02 audio using canonical CosyVoice3 on OPC in a future implement WP. Text from `Docs/161`/`Docs/160`, generate only the 17 accepted candidates, store outputs outside Git, record sha/bytes/sample-rate evidence, no runtime playback, no product readiness. Preferred when current evidence supports the canonical CosyVoice3 service.
- Option C — 用非 canonical TTS / OpenRouter probe 生成。应拒绝或仅留作 fallback；它不匹配 canonical Joi 声音。
- Option C — Generate with non-canonical TTS / OpenRouter probe. Should be rejected or reserved as fallback; it would not match the canonical Joi voice.
- Option D — 生成并把音频提交进 Git。必须拒绝。
- Option D — Generate and commit audio to Git. Must be rejected.
- Option E — 生成并立即标记 runtime-ready。必须拒绝。
- Option E — Generate audio and immediately mark runtime-ready. Must be rejected.
- Option F — 同时产出 canonical 源 WAV 与浏览器可审听派生件。当 float-WAV 浏览器兼容仍是阻塞时可选或 defer；须明确区分「生成」与「转码/派生」，产物全部留 Git 之外，且仍须未来 Owner 审听。
- Option F — Generate both canonical source WAV and a browser-audition-compatible derivative. May be selected or deferred when float-WAV browser support remains a blocker; must clearly distinguish generation from transcoding/derivative, keep all outputs outside Git, and still require a future Owner audition.

---

## 8. 选定选项 / Selected option

选定 **Option B**（canonical CosyVoice3 / OPC，未来 implement WP 生成），并对 **Option F 做 defer 处理**（见 §14）。拒绝 Option C（非 canonical，声音不一致）、Option D（提交音频进 Git）、Option E（生成即标 runtime-ready）。本 DEC 不实施生成。

Selected **Option B** (canonical CosyVoice3 / OPC, generation in a future implement WP), with **Option F deferred** (see §14). Rejects Option C (non-canonical, voice inconsistent), Option D (commit audio to Git), and Option E (mark runtime-ready upon generation). This DEC implements no generation.

---

## 9. 决策理由 / Decision rationale

`Docs/141` 已验真 canonical CosyVoice3（`joi-cosyvoice3-opc-a1` @ 8897，`Fun-CosyVoice3-0.5B`，24000 Hz，canonical 参考音）常驻可用，且真实链已端到端产出真实 CosyVoice WAV——这是声音一致性的唯一可证基线，故 Option B 优于 Option C。Option D/E 直接违反 Git 二进制红线与 runtime 红线，必须拒绝。float-WAV 浏览器兼容是 `Docs/153` 记录的已知风险，但转码属音频处理，应与「生成」分离，故 Option F 不在本 DEC 内执行，留作后续 staging WP 验证后再行裁定（§14）。

`Docs/141` has verified that the canonical CosyVoice3 (`joi-cosyvoice3-opc-a1` @ 8897, `Fun-CosyVoice3-0.5B`, 24000 Hz, canonical reference voice) is resident and usable, and the real chain has produced a real CosyVoice WAV end-to-end — the only provable baseline for voice consistency, so Option B beats Option C. Options D/E directly violate the Git-binary and runtime redlines and must be rejected. The float-WAV browser compatibility is a known risk recorded in `Docs/153`, but transcoding is audio processing and must be separated from "generation", so Option F is not executed within this DEC and is left for the later staging WP to verify before being adjudicated (§14).

---

## 10. 生成范围 / Generation scope

输入源：`Docs/161`/`Docs/160` 的 17 条 `accepted_text` 候选，**仅此 17 条**，不增、不改、不臆造文本。

Input source: the 17 `accepted_text` candidates from `Docs/161`/`Docs/160`, **these 17 only**, with no addition, alteration, or invention of text.

未来资产 ID 策略（planned IDs only，本 DEC 不创建、不写 registry）：候选 `candidate_id`（`MRX-<CAT>-NNN`，续 Batch 01 矩阵编号）即为**计划资产 ID**，未来生成产物文件名 `<planned_asset_id>.wav`。17 个 planned IDs：`MRX-THK-003/004/005`、`MRX-TRN-003/004/005`、`MRX-BND-003/004/005`、`MRX-RPR-003/004/005`、`MRX-EMO-004`、`MRX-PRE-004`、`MRX-CON-004`、`MRX-REA-004`、`MRX-ACK-004`。这些仅为 planned IDs，非 runtime ID，未进 registry。

Future asset ID policy (planned IDs only; this DEC creates none and writes no registry): each candidate's `candidate_id` (`MRX-<CAT>-NNN`, continuing the Batch 01 matrix numbering) is the **planned asset ID**, and future generated output files are named `<planned_asset_id>.wav`. The 17 planned IDs: `MRX-THK-003/004/005`, `MRX-TRN-003/004/005`, `MRX-BND-003/004/005`, `MRX-RPR-003/004/005`, `MRX-EMO-004`, `MRX-PRE-004`, `MRX-CON-004`, `MRX-REA-004`, `MRX-ACK-004`. These are planned IDs only, not runtime IDs, and not in any registry.

---

## 11. 引擎 / 声音策略 / Engine / voice policy

引擎：canonical CosyVoice3 服务 `joi-cosyvoice3-opc-a1`（`Fun-CosyVoice3-0.5B`），运行于 OPC `127.0.0.1:8897`，未来生成须经受治理窄路径/隧道访问，不得依赖 provider 默认端口误配。声音：canonical Joi 参考音 `joi_canonical_ref_v1.wav`，须与 Batch 01 同一参考音以保持声音一致性；不得换音色、不得用非 canonical 引擎。生成必须发生在 OPC（canonical 服务所在），不得在 HIMO 本地另起非 canonical 合成。

Engine: the canonical CosyVoice3 service `joi-cosyvoice3-opc-a1` (`Fun-CosyVoice3-0.5B`), running on OPC `127.0.0.1:8897`; future generation must use a governed narrow path/tunnel and must not rely on a misconfigured provider default port. Voice: the canonical Joi reference voice `joi_canonical_ref_v1.wav`, the same reference as Batch 01 to preserve voice consistency; no timbre change, no non-canonical engine. Generation must occur on OPC (where the canonical service lives) and must not start a non-canonical synthesis locally on HIMO.

---

## 12. 输出格式策略 / Output format policy

输出 `.wav`，目标 `sample_rate=24000` Hz、mono，与 canonical 服务证据一致（`Docs/141`/`Docs/153`）。canonical 源格式为 IEEE-float WAV（`wav_float32`），本 DEC **接受 float WAV 作为 canonical 源真值**；是否需要 PCM16 审听派生件取决于浏览器兼容验证结果，留 §14 处理。本 DEC 不执行任何转码。

Output `.wav`, target `sample_rate=24000` Hz, mono, consistent with the canonical service evidence (`Docs/141`/`Docs/153`). The canonical source format is IEEE-float WAV (`wav_float32`); this DEC **accepts float WAV as the canonical source truth**; whether a PCM16 audition derivative is needed depends on the browser-compatibility verification result, handled in §14. This DEC performs no transcoding.

---

## 13. 存储 / 产物策略 / Storage / artifact policy

未来生成产物必须留在 Git 之外：OPC 输出路径与/或 HIMO 被忽略的 staging 路径 `artifacts/tts-audio/micro_response_dev/`（已 `.gitignore`，现以 `!!` 出现，不得 track/stage/unignore）。原始 OPC 绝对路径不得进入面向用户/面向客户端的记录，只记安全描述符（如 `Docs/153` 的 `stagedFileName` / `routeKind` / `devOnly` / `bytes`，不记原始源/目标绝对路径）。

Future generated artifacts must remain outside Git: the OPC output path and/or the HIMO Git-ignored staging path `artifacts/tts-audio/micro_response_dev/` (already `.gitignore`d, currently shown as `!!`, must not be tracked/staged/unignored). Raw OPC absolute paths must not enter user-/client-facing records; only safe descriptors are recorded (as in `Docs/153`: `stagedFileName` / `routeKind` / `devOnly` / `bytes`, with no raw source/destination absolute path).

---

## 14. 浏览器播放兼容策略 / Browser playback compatibility policy

已知风险：canonical 24 kHz mono IEEE-float WAV 在部分浏览器可能不发声（`Docs/153`）。本 DEC 决定：**(a)** canonical float WAV 为源真值并永久保留；**(b)** 未来 audition-staging WP 必须先验证浏览器能否播放 canonical float WAV，若可播放则无需派生件；**(c)** 若浏览器不支持，则 PCM16 审听派生件的转码属音频处理，须由**独立后续 DEC**授权后在专门 WP 内执行，不得在生成 WP 顺带转码；**(d)** 在派生件就绪前，Owner 可用支持 float WAV 的本地播放器审听。本 DEC 不执行转码。

Known risk: the canonical 24 kHz mono IEEE-float WAV may be silent in some browsers (`Docs/153`). This DEC decides: **(a)** the canonical float WAV is the source truth and is retained permanently; **(b)** the future audition-staging WP must first verify whether a browser can play the canonical float WAV, and no derivative is needed if it plays; **(c)** if the browser does not support it, transcoding to a PCM16 audition derivative is audio processing and must be authorized by a **separate later DEC** and executed in a dedicated WP, never bundled into the generation WP; **(d)** until a derivative exists, the Owner may audition using a local float-WAV-capable player. This DEC performs no transcoding.

---

## 15. 证据 / manifest 策略 / Evidence / manifest policy

未来生成必须为每条记录：`sha256`、`bytes`、`sample_rate`、（若可安全获得）`duration`、源 `candidate_id` / planned asset ID、源 `candidate_text`、生成引擎（`Fun-CosyVoice3-0.5B`）、生成时间。证据以 docs/metadata 形式记录，不入 registry runtime 字段，不含原始 OPC 绝对路径。registry 提升另由后续 DEC/implement 处理。

Future generation must record per item: `sha256`, `bytes`, `sample_rate`, (if safely available) `duration`, source `candidate_id` / planned asset ID, source `candidate_text`, generation engine (`Fun-CosyVoice3-0.5B`), and generation time. Evidence is recorded as docs/metadata, not into registry runtime fields, and without raw OPC absolute paths. Registry promotion is handled separately by a later DEC/implement.

---

## 16. Owner 审听策略 / Owner audition policy

生成产物**必须**经 Owner 音频审听，方法沿用 Batch 01：受治理 staging helper → Git-ignored dev cache → 只读 dev 路由 + 双 gate 手动 audition。无自动 `audition_pass`；在 Owner 给出逐条 pass/reject/reroll 结论前，不得 registry 提升。Batch 01 的「pass → `audition_pass`」语义（DEC-122）同样适用于 Batch 02。

Generated artifacts **must** go through Owner audio audition, using the Batch 01 method: governed staging helper → Git-ignored dev cache → read-only dev route + dual-gate manual audition. No auto `audition_pass`; no registry promotion until the Owner gives a per-item pass/reject/reroll verdict. The Batch 01 "pass → `audition_pass`" semantics (DEC-122) apply equally to Batch 02.

---

## 17. registry 策略 / Registry policy

本 DEC 不改 registry。未来 registry 提升只能在 Owner 审听通过后，由专门的 promotion DEC/implement WP 处理，且为 additive 治理证据（如 `audition_pass`），不改任何 runtime 标志。Batch 02 资产是否新建独立 registry 文件或并入既有 registry，留该 promotion WP 决定。

This DEC changes no registry. Future registry promotion may occur only after an Owner audition pass, handled by a dedicated promotion DEC/implement WP, and only as additive governance evidence (such as `audition_pass`) without changing any runtime flag. Whether Batch 02 assets get a new standalone registry file or are merged into the existing registry is left to that promotion WP.

---

## 18. 运行时播放状态 / Runtime playback status

运行时播放保持 BLOCKED。未来生成的 Batch 02 资产须保持 `runtime_ready=no`、`runtime_enabled=false`、`client_visible=false`，无运行时播放、无 autoplay、无 programmatic playback。This does not enable runtime playback.

Runtime playback remains BLOCKED. Future generated Batch 02 assets must remain `runtime_ready=no`, `runtime_enabled=false`, `client_visible=false`, with no runtime playback, no autoplay, and no programmatic playback. This does not enable runtime playback.

---

## 19. DEC-111 覆盖门状态 / DEC-111 coverage gate status

DEC-111 仍 **NOT satisfied**。当前 `audition_pass` 计数 23（< 30）。本 DEC 不改变该计数：文本接受不是音频接受，计划不是产物。DEC-111 只能在音频生成、Owner 审听、registry 提升与覆盖门重算完成后才能重新计算。This does not satisfy DEC-111.

DEC-111 is still **NOT satisfied**. The current `audition_pass` count is 23 (< 30). This DEC does not change that count: text acceptance is not audio acceptance, and a plan is not an artifact. DEC-111 can only be recalculated after audio generation, Owner audition, registry promotion, and coverage gate recalculation are complete. This does not satisfy DEC-111.

---

## 20. 未来 WP 序列 / Future WP sequence

1. `WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-GENERATION-IMPLEMENT`：须 Owner kickoff；窄授权 OPC 访问；只生成 17 条接受候选；不向 Git 提交音频。
1. `WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-GENERATION-IMPLEMENT`: requires Owner kickoff; narrowly authorized OPC access; generates only the 17 accepted candidates; commits no audio to Git.
2. `WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-AUDITION-STAGING-AND-UI`：把产物 stage 到被忽略的 dev cache；建安全 audition 列表;验证浏览器播放(见 §14)。
2. `WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-AUDITION-STAGING-AND-UI`: stages artifacts into the ignored dev cache; builds a safe audition list; verifies browser playback (see §14).
3. `WP-VOICE-MICRO-RESPONSE-BATCH02-OWNER-AUDIO-VERDICT-RECORD`：Owner pass / reject / reroll。
3. `WP-VOICE-MICRO-RESPONSE-BATCH02-OWNER-AUDIO-VERDICT-RECORD`: Owner pass / reject / reroll.
4. `WP-VOICE-MICRO-RESPONSE-BATCH02-AUDITION-PASS-REGISTRY-PROMOTION-DEC-OR-IMPLEMENT`：在允许时提升结论。
4. `WP-VOICE-MICRO-RESPONSE-BATCH02-AUDITION-PASS-REGISTRY-PROMOTION-DEC-OR-IMPLEMENT`: promotes verdicts if allowed.
5. `WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-RECALCULATION`：提升后重算 DEC-111。
5. `WP-VOICE-MICRO-RESPONSE-COVERAGE-GATE-STATUS-RECALCULATION`: recalculates DEC-111 after promotion.

不推荐下一步直接 runtime playback。

Runtime playback is not recommended as the next step.

---

## 21. Redlines / 红线

docs-only / DEC-only；未生成音频；未调用 OPC/CosyVoice/TTS/inference；未访问 `/data/joi-voice-lab/**`；未复制文件；未创建/stage `.wav`；未改 registry JSON（`micro_response_asset_registry.batch01.v1.json` 未动）；未改 `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider 接口/`DuplexOrchestrator`/`turnController`/`package.json`/`package-lock.json`/`tsconfig*`/scripts/frozen exception ledger；未重启 HIMO 8891；未发 roadshow 信号；未启用运行时播放；未提升 `runtime_ready`/`runtime_enabled`/`client_visible`；未声明产品就绪；未声明 DEC-111 满足；未提交音频/模型/二进制（`artifacts/tts-audio/micro_response_dev/*.wav` 仍 gitignored，以 `!!` 存在，未 track/stage/unignore）；未触 Walla WEM；未改 Google Drive mirror；未改 DEC-105/111/116/117/119/120/122 边界。

docs-only / DEC-only; generated no audio; called no OPC/CosyVoice/TTS/inference; accessed no `/data/joi-voice-lab/**`; copied no file; created/staged no `.wav`; changed no registry JSON (`micro_response_asset_registry.batch01.v1.json` untouched); changed no `src/**`/`tests/**`/`public/**`/endpoint/route/WebSocket schema/`ClientMessage`/`ServerMessage`/provider interface/`DuplexOrchestrator`/`turnController`/`package.json`/`package-lock.json`/`tsconfig*`/scripts/frozen exception ledger; did not restart HIMO 8891; sent no roadshow signal; enabled no runtime playback; promoted no `runtime_ready`/`runtime_enabled`/`client_visible`; claimed no product readiness; claimed no DEC-111 satisfaction; committed no audio/model/binary (`artifacts/tts-audio/micro_response_dev/*.wav` remain gitignored, present as `!!`, untracked/unstaged/not-unignored); did not touch Walla WEM; did not edit the Google Drive mirror; changed no DEC-105/111/116/117/119/120/122 boundary.

---

## 22. 验收标准 / Acceptance Criteria

验收标准 / Acceptance Criteria：
- 新增 `Docs/162` 为 DEC-123，含全部 23 节，bilingual 中文先行；`DECISION_LOG.md` 追加 DEC-123；manifest/CHANGELOG/WORKING_ON 已更新。
- `Docs/162` is added as DEC-123 with all 23 sections, bilingual Chinese-first; `DECISION_LOG.md` appends DEC-123; manifest/CHANGELOG/WORKING_ON updated.
- 选定 Option B、defer Option F、拒绝 Option C/D/E，理由可证（基于 `Docs/141`/`Docs/153` 证据）。
- Option B selected, Option F deferred, Options C/D/E rejected, with provable rationale (based on `Docs/141`/`Docs/153` evidence).
- 未生成音频、未改 registry、未改实现面、未启用 runtime、未声明 DEC-111 满足；`after:verify` 全过；audio/binary guard clean。
- No audio generated, no registry change, no implementation-surface change, no runtime enablement, no DEC-111 satisfaction claim; `after:verify` passes; audio/binary guard clean.

---

## 23. 参考 / References

- `Docs/161`（Batch 02 Owner 文本评审记录：17 条 `accepted_text`）。
- `Docs/160`（Batch 02 文本审阅准备包）。
- `Docs/159`（Batch 02 覆盖扩充计划）。
- `Docs/158`（覆盖门状态核算：23 audition_pass）。
- `Docs/157`/`Docs/156`（DEC-122：`audition_pass` 提升语义与实现）。
- `Docs/153`（Batch 01 资产可听 audition：24kHz mono float WAV、sha/bytes 证据、float WAV 浏览器风险、staging/dev 路由）。
- `Docs/141`（canonical CosyVoice3 常驻验真：`joi-cosyvoice3-opc-a1` @ 8897、`Fun-CosyVoice3-0.5B`、24000 Hz、参考音）。
- `Docs/129`（DEC-111：覆盖门）。
- 基线 `566ec19`。

- `Docs/161` (Batch 02 Owner text review record: 17 `accepted_text`).
- `Docs/160` (Batch 02 text review prep packet).
- `Docs/159` (Batch 02 coverage expansion plan).
- `Docs/158` (coverage gate status calculation: 23 audition_pass).
- `Docs/157`/`Docs/156` (DEC-122: `audition_pass` promotion semantics and implementation).
- `Docs/153` (Batch 01 audible audition: 24 kHz mono float WAV, sha/bytes evidence, float-WAV browser risk, staging/dev route).
- `Docs/141` (canonical CosyVoice3 resident verification: `joi-cosyvoice3-opc-a1` @ 8897, `Fun-CosyVoice3-0.5B`, 24000 Hz, reference voice).
- `Docs/129` (DEC-111: coverage gate).
- Baseline `566ec19`.
