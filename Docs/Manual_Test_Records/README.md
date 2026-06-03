# `Docs/Manual_Test_Records/` — 目录入口
# `Docs/Manual_Test_Records/` — Directory Entry Point

> 本目录是 **MTRS · Manual Test Record System**（手工测试记录系统）的 record 落地处。
>
> **章程见 [`Docs/51_Manual_Test_Record_System_zh.md`](../51_Manual_Test_Record_System_zh.md)。**

---

## §0. 目录用途 / Purpose

本目录归档下列**手工执行**测试的证据快照：

- Roadshow verification（emitter `--validate` / single owner-authorized send / `/api/dev/roadshow/*` 验证）
- Apple Bridge synthetic signal（MacBook Pro Codex 合成 scenario，**非**真实 Apple 传感器）
- himo-tui smoke / TTY observation（`--mock --once` / `--target ... --once` / NO_COLOR 变体 / `--ws` opt-in pull）
- curl health / static / history checks（`/health` / `/roadshow-simulator.js` / `/api/dev/roadshow/history` / `/latest`）
- SSH tunnel checks（`ssh -L 7777:127.0.0.1:8891` 建立 / `ss -ltnp` 验证 / 关闭）
- Debug Console / Web UI visual checks（浏览器打开 `debug.html`，观察 Roadshow Panel / State Narrative）
- Demo dry-run combo（emitter + himo-tui + Debug Console 三视图联合证据）

**不**归档的内容：自动化单测本体、`npm install` 日志、`gate verify` 输出、真实用户数据、原始传感器数据、secrets / tokens / private keys、binary media、CI logs、plan-only 草案。详见章程 §3 / §4。

---

## §1. 关键约定 / Conventions

### Append-only
- 一条 record 一经 commit，**只允许**通过 `Superseded` + `superseded_by` 字段单向迁移
- **不允许**软删除；**不允许**追溯改写历史 record 内容
- 章程改动**不**追溯改写旧 record

### Manifest 策略
| 文件 | 是否进 `Docs/DOC_MANIFEST.json` |
| --- | --- |
| `Docs/51_Manual_Test_Record_System_zh.md`（章程） | **是**（`operational_docs`） |
| `Docs/Manual_Test_Records/README.md`（本文件） | **是**（`operational_docs`） |
| `Docs/Manual_Test_Records/<date>_<wp>_*.md`（单条 records） | **否** |

单条 records 不入 manifest 的理由：(1) 高频 append，避免 manifest 膨胀；(2) record 是 evidence snapshot 不是 governance artifact；(3) 下方 `## Index` 已提供导航；(4) `git log -- Docs/Manual_Test_Records/` 是辅助检索手段。

### 文件命名
```
Docs/Manual_Test_Records/<YYYY-MM-DD>_<wp-id-lowercase>_<short-tag>.md
```
- `<YYYY-MM-DD>`：测试**执行**日期；归档日期写在 record `Front-matter` 的 `archived_at`
- `<wp-id-lowercase>`：WP ID 全小写连字符化
- `<short-tag>`：语义化短标签（`apple-bridge` / `tui-smoke` / `roadshow-rehearsal`）
- 只用 ASCII；不含中文 / emoji / 空格
- 同日同 WP 多条用 `_r2` / `_followup` 等区分

详细约束见章程 §6。

---

## §2. Redaction Checklist / 红线自核清单

每次落 record 前 worker **必须**自核（与章程 §8 R1-R10 一一对应）：

- [ ] **R1 No secret** — secret-prefix 正则全文扫描命中数 = 0（具体正则在 WP kickoff 验证命令清单中给出，不在本 README 字面化以免 grep 误报）
- [ ] **R2 No token** — 不嵌入 GitHub PAT / GH CLI token / deploy token / cookie
- [ ] **R3 No private key** — 不嵌入 `~/.ssh/id_*` / `joi_github_readonly_ed25519` / PEM / PGP block
- [ ] **R4 No raw sensor** — 不嵌入摄像头帧 / 麦音频 / AVFoundation / Vision / CoreML / HealthKit / ARKit / Photos / depth / lidar / GSR / heart-rate 任一原始输出
- [ ] **R5 No real user data** — 不嵌入真实 utterance / chat / PII / email / 电话 / 真名 / 地址
- [ ] **R6 sessionId / turnId redaction** — 末 6 字符 + 前缀 `…`，与 `src/tools/tui/ws.ts` `redactSessionId` 一致
- [ ] **R7 Local path redaction** — 不嵌入 macOS 个人 home 目录路径（filesystem root 下 `Users` 目录形态）与 Windows 个人 home 目录路径（`C:` 盘下 `Users` 目录形态）；HIMO-KL-JOI 上 `/home/agent/Joi_Prototype/...` 保留为 canonical anchor
- [ ] **R8 No binary media** — 不附 `.png` / `.jpg` / `.gif` / `.mp3` / `.wav` / `.mp4` / `.mov` / `.zip` 等
- [ ] **R9 No frozen path touch as record evidence** — record 不作为 frozen-path 改动证据
- [ ] **R10 No impersonation** — record 不冒充 owner 决策；不替代 DECISION_LOG

> **机器化自核**：完整的 redaction grep 命令以及 forbidden-path diff guard 命令由各 WP kickoff 在验证命令清单中给出（参考 `WP-QA-01-MTRS-IMPLEMENT` kickoff §验证命令 3-4），本 README 不字面化具体正则形态以避免自身触发 redline grep 自指 false positive。

---

## §3. Index / 反向时序索引

> **约定**：本 Index 按 record `executed_at` 倒序；单条 record **不**进 `DOC_MANIFEST.json`，本 Index 是规范导航点。
>
> "pre-MTRS sibling"：在 MTRS 章程之前以 ad-hoc Doc 编号归档的同类 evidence；保留 in-tree、字节等价，仅在此 soft-pointer 引用。

### 2026-06-03 · WP-VOICE-DUPLEX-08C-R2-OWNER-LISTENING-FEEDBACK-RECORD · Owner feedback on ack/presence reroll

- File: [`2026-06-03_wp-voice-duplex-08c-r2-owner-listening-feedback.md`](./2026-06-03_wp-voice-duplex-08c-r2-owner-listening-feedback.md)
- WP: `WP-VOICE-DUPLEX-08C-R2-OWNER-LISTENING-FEEDBACK-RECORD`
- Canonical baseline: `f62da65` (`docs(voice): archive micro-response ack presence reroll`)
- Executing worker: Win11 · Codex GPT-5.5 → HIMO-KL-JOI
- Canonical source: HIMO-KL-JOI VPS
- Status: `Owner Listening Feedback · Non-frozen · Docs-only`
- Summary: Archives Owner listening feedback for the 08C-R2 acknowledgement / presence reroll package. Owner reports `08c_r2_presence_zh_soft_002.wav` / `我在听。` and `08c_r2_ack_zh_soft_002.wav` / `嗯嗯。` have problems; all other R2 files are accepted as candidates for later registry discussion. No OPC execution, no audio generation, no runtime/schema/provider/interface change, no endpoint, no Unity, no mixer/ducking/AEC, no Git binary. Does not enter 08D registry DEC.

### 2026-06-03 · WP-VOICE-DUPLEX-08C-R2-MICRO-RESPONSE-ACK-PRESENCE-REROLL · Ack/presence reroll smoke

- File: [`2026-06-02_wp-voice-duplex-08c-r2-micro-response-ack-presence-reroll.md`](./2026-06-02_wp-voice-duplex-08c-r2-micro-response-ack-presence-reroll.md)
- WP: `WP-VOICE-DUPLEX-08C-R2-MICRO-RESPONSE-ACK-PRESENCE-REROLL`
- Canonical baseline: `c60f500` (`docs(voice): archive micro-response asset eval record`)
- Executing worker: Win11 · Codex GPT-5.5 → HIMO-KL-JOI → OPC 4×4090
- Canonical source: HIMO-KL-JOI VPS
- Status: `Operational · Synthetic Ack/Presence Reroll Evidence · Non-frozen`
- Summary: Records Owner's 08C listening updates (`08c_ack_zh_soft_001` rejected as generation failed; `08c_presence_zh_soft_001` rejected for tone mismatch) and performs a narrow OPC-local synthetic-only reroll limited to acknowledgement / presence. Generated `8/8` WAV assets under `/data/joi-voice-lab/assets/micro-response/08c-r2-smoke/`; `6` objective-pass-pending-Owner candidates, `1` Owner-review candidate, `1` duration rejection. Audio, raw metrics and logs remain OPC-local; Git records only metadata, hashes, paths and redline checks. No request-level reference audio / `prompt_wav`, no real voice, no clone/adaptation/fine-tune, no runtime/schema/provider/interface change, no endpoint, no Unity, no mixer, no AEC, no Git binary. Does not enter 08D registry DEC.

### 2026-06-02 · WP-VOICE-DUPLEX-08C-MICRO-RESPONSE-ASSET-EVAL-RECORD · Synthetic micro-response asset smoke

- File: [`2026-06-02_wp-voice-duplex-08c-micro-response-asset-eval-record.md`](./2026-06-02_wp-voice-duplex-08c-micro-response-asset-eval-record.md)
- WP: `WP-VOICE-DUPLEX-08C-MICRO-RESPONSE-ASSET-EVAL-RECORD`
- Canonical baseline: `61070db` (`docs(voice): add synthetic micro-response asset generation plan`)
- Executing worker: Win11 · Codex GPT-5.5 → HIMO-KL-JOI → OPC 4×4090
- Canonical source: HIMO-KL-JOI VPS
- Status: `Operational · Synthetic Asset Eval Evidence · Non-frozen`
- Summary: OPC-local A1 CosyVoice3 HTTP service generated the 08B approved short-text first batch as synthetic-only micro-response WAV assets: `11/11` synthesis OK, `4` objective-smoke candidate pass, `2` Owner-listening review candidates, `5` rejected for objective duration overflow. Audio, raw metrics and logs remain OPC-local under `/data/joi-voice-lab/{assets,evals,logs}/micro-response/08c-smoke/`; Git records only metadata, hashes, paths and redline checks. No request-level reference audio / `prompt_wav`, no real voice, no voice clone / adaptation / fine-tune, no runtime/schema/provider/interface change, no endpoint, no Unity, no mixer, no AEC, no Git binary.

### 2026-06-02 · WP-VOICE-RT-P-A3-AUDIO-TRANSPORT-IMPLEMENT · Main Voice artifact route

- File: [`2026-06-02_wp-voice-rt-p-a3-audio-transport_main-voice-artifact-route.md`](./2026-06-02_wp-voice-rt-p-a3-audio-transport_main-voice-artifact-route.md)
- WP: `WP-VOICE-RT-P-A3-AUDIO-TRANSPORT-IMPLEMENT`
- Canonical baseline: `f7f0e49` (`feat(voice): add CosyVoice TTS provider`)
- Executing worker: Win11 · Codex GPT-5.5 → HIMO-KL-JOI
- Canonical source: HIMO-KL-JOI VPS
- Status: `Operational · Smoke Evidence · Non-frozen`
- Summary: Implements Main Voice audio transport over the existing GAP-04 artifact route only. Debug Console now probes `/audio/tts-audio/<sessionId>/<turnId>.wav` first, then `.mp3`, then `.opus` after `turn_finished`, using route-safe session/turn segments and `HEAD` preflight before setting the visible `<audio>` control. No new endpoint, no WebSocket schema field, no Unity, no micro-response, no mixer, no AEC, no runtime restart, no audio generation. Validation: UI sentinel test `369 passed`, `npm run build` passed, full `npm run after:verify` passed with `1933 passed | 2 skipped`, HIMO 8891 health OK, existing A2 WAV artifact route returned `200 audio/wav` with `content-length: 65324`. Live `/debug.html` on current 8891 returned `404`, so no browser visual pass was claimed.

### 2026-06-02 · WP-VOICE-RT-P-A2-COSYVOICE-TTS-PROVIDER-IMPLEMENT · CosyVoice TTS provider smoke

- File: [`2026-06-02_wp-voice-rt-p-a2-cosyvoice-tts-provider_cosyvoice-provider.md`](./2026-06-02_wp-voice-rt-p-a2-cosyvoice-tts-provider_cosyvoice-provider.md)
- WP: `WP-VOICE-RT-P-A2-COSYVOICE-TTS-PROVIDER-IMPLEMENT`
- Canonical baseline: `fa47e7a` (`docs(voice): archive OPC CosyVoice3 service smoke`)
- Executing worker: Win11 · Codex GPT-5.5 → HIMO-KL-JOI → OPC 4×4090
- Canonical source: HIMO-KL-JOI VPS
- Status: `Historical · Smoke Evidence · Non-frozen`
- Summary: Adds HIMO-side `CosyVoiceTtsProvider` behind `TTS_PROVIDER=cosyvoice` + `JOI_COSYVOICE_TTS_ENABLED=true`, preserving the existing text-only `StreamingTTSProvider` contract while writing OPC-returned WAV bytes to gitignored `artifacts/tts-audio/<sessionId>/<turnId>.wav` for the existing GAP-04 audio route. Targeted tests 29/29 and `npm run build` passed. Real smoke used a temporary HIMO tunnel to the A1 OPC service and generated `a2-smoke/V1-002.wav` (65,324 bytes, mono 16-bit PCM 24kHz, sha256 `3243d10d…`); audio route HEAD returned 200; tunnel closed; HIMO 8891 remained healthy; OPC log text redaction check OK. No new endpoint, no interface/schema change, no runtime restart, no model download, no Docker/container touch, no vendor API, no Git binary.

### 2026-06-02 · WP-VOICE-RT-P-A1-OPC-INFERENCE-SERVICE-IMPLEMENT · CosyVoice3 OPC localhost service smoke

- File: [`2026-06-02_wp-voice-rt-p-a1-opc-inference-service_cosyvoice3-service.md`](./2026-06-02_wp-voice-rt-p-a1-opc-inference-service_cosyvoice3-service.md)
- WP: `WP-VOICE-RT-P-A1-OPC-INFERENCE-SERVICE-IMPLEMENT`
- Canonical baseline: `93bd819` (`docs(affect): add WEM compatibility plan`)
- Executing worker: Win11 · Codex GPT-5.5 → HIMO-KL-JOI → OPC 4×4090
- Canonical source: HIMO-KL-JOI VPS
- Status: `Historical · Smoke Evidence · Non-frozen`
- Summary: DEC-079 Phase A1 OPC-local CosyVoice3 HTTP inference service implemented under `/data/joi-voice-lab/services/cosyvoice3-http/` (not in Git), bound to `127.0.0.1:8897` only, running in existing micromamba env `voice-cosy-sft-py310-v2` with repo commit `074ca6d` and canonical seed `joi_canonical_ref_v1.wav` (`da8b43c2…`). Health ready (`load_s=10.051`, 24kHz); HIMO temporary SSH tunnel health passed and closed; public `111.47.157.18:8897` not reachable; 2 synthetic POST smokes OK (`我在。`, `我听着。` speed 0.9) producing OPC-only 16-bit PCM WAVs + metrics JSON. Log-suppression fix applied so service log does not retain request/prompt text after restart. No HIMO 8891 runtime integration, no Docker/container touch, no model download, no real voice capture, no Git binary.

### 2026-06-02 · WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01 · Route B canonical voice v1 LOCKED

- File: [`2026-06-02_wp-voice-identity-canonical-01_routeb-canonical-locked.md`](./2026-06-02_wp-voice-identity-canonical-01_routeb-canonical-locked.md)
- WP: `WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01`（Route B canonical lock）
- Canonical baseline: `7a61103`
- Executing worker: Win11 · Cursor · Opus + Owner listening → HIMO-KL-JOI → OPC 4×4090
- Canonical source: HIMO-KL-JOI VPS
- Status: `Operational · Route B Canonical Voice v1 · Non-frozen · Future-adjustable`
- Summary: JOI canonical Mandarin female voice v1 locked (Route B, designed-synthetic, zero-cost). Recipe: CosyVoice3 zero-shot + designed-synthetic seed `joi_canonical_ref_v1.wav` (origin: CV2 gentle instruct over demo prompt, no real human) + `You are a helpful assistant.<|endofprompt|>` prefix. Owner confirmed 18/20 directly usable; short phrases V1-001 (reroll2) and V1-004 (slow) replaced by chosen variants. Audio + seed stay on OPC (`/data/joi-voice-lab/...`) and staged to HIMO non-repo; nothing in Git. Voice is future-adjustable (swap seed / Route A real voice / fine-tune); not a final identity; no runtime integration (needs DEC).

### 2026-06-01 · WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01 · Route B (designed-synthetic, instruct) attempt 1

- File: [`2026-06-01_wp-voice-identity-canonical-01_synth-b-instruct.md`](./2026-06-01_wp-voice-identity-canonical-01_synth-b-instruct.md)
- WP: `WP-VOICE-IDENTITY-GOVERNANCE-CANONICAL-01`（Route B execution attempt 1）
- Canonical baseline: `f8b9ea7` (`docs(voice): plan canonical reference voice source decision`)
- Executing worker: Win11 · Cursor · Opus → HIMO-KL-JOI → OPC 4×4090
- Canonical source: HIMO-KL-JOI VPS
- Status: `Historical · Smoke Evidence · Non-frozen`
- Summary: Owner picked Doc 76 Route B (designed-synthetic). Attempt 1 uses CosyVoice2-0.5B `inference_instruct2` with a gentle/soft/slow/caring instruct to inject the softness/emotion missing from the smoke baseline, without recording a real human. OK 8/8 (24kHz, load 8.18s, warm RTF ~0.46–1.17). Audio staged to HIMO non-repo `/tmp/joi-voice-canonical-b/` (gentle vs plain-zero-shot baseline side-by-side) for Owner subjective comparison — PENDING. Not the final canonical voice; instruct may shift timbre; Route A (licensed voice talent) remains the quality-ceiling option. No real recording, no runtime, no Git binary, no fine-tune.

### 2026-06-01 · WP-VOICE-OPC-CLONE-SMOKE-01 · subjective A/B listening eval

- File: [`2026-06-01_wp-voice-opc-clone-smoke-01_subjective-ab.md`](./2026-06-01_wp-voice-opc-clone-smoke-01_subjective-ab.md)
- WP: `WP-VOICE-OPC-CLONE-SMOKE-01`（subjective A/B follow-up）
- Canonical baseline: `3615a3f` (`docs(voice): archive OPC dual-route local clone smoke`)
- Executing worker: Win11 · Owner local listening → HIMO-KL-JOI · Opus
- Canonical source: HIMO-KL-JOI VPS
- Status: `Historical · Subjective Eval · Non-frozen`
- Summary: Owner 1-5 scores on demo-reference A/B. CosyVoice2-0.5B avg 3.2 (naturalness 5 / softness 1 / presence 3 / emotion 2 / consistency 5); GPT-SoVITS v2 avg 3.0 (5 / 1 / 2 / 2 / 5). Both: full naturalness+consistency but low softness/emotion — reference-driven (same neutral demo ref), not a model gap. Recommended primary engine: CosyVoice2-0.5B (pending Owner confirm); gating next step is a soft/warm canonical reference voice (separate governance WP). Not a canonical-voice decision; no Git binary.

### 2026-06-01 · WP-VOICE-OPC-CLONE-SMOKE-01 · dual-route local clone smoke

- File: [`2026-06-01_wp-voice-opc-clone-smoke-01_dual-route.md`](./2026-06-01_wp-voice-opc-clone-smoke-01_dual-route.md)
- WP: `WP-VOICE-OPC-CLONE-SMOKE-01`
- Canonical baseline: `fc81b7b` (`docs(voice): plan OPC local clone smoke (CosyVoice2 + GPT-SoVITS)`)
- Executing worker: Win11 · Cursor · Opus → HIMO-KL-JOI → OPC 4×4090
- Canonical source: HIMO-KL-JOI VPS
- Status: `Historical · Smoke Evidence · Non-frozen`
- Summary: OPC-local zero-shot smoke with a throwaway demo Mandarin female reference + Doc 72 safe text (8 items). CosyVoice2-0.5B `OK 8/8` (24kHz, load 9.2s, rtf_avg 0.81, Apache-2.0 clean); GPT-SoVITS v2 `OK 8/8` (32kHz, load 2.9s, rtf_warm 0.52, code MIT + pretrained `LICENSE_UNVERIFIED`, eval-only); Fun-CosyVoice3-0.5B `BLOCKED 0/8` (repo-version hift/vocoder dim incompatibility). Audio stays on OPC + staged to HIMO `/tmp` (not in Git); Owner subjective A/B blind listening pending. No runtime integration, no fine-tune, no canonical-voice decision, no real user voice.

### 2026-05-31 · JOI Model Depot HIMO-mediated Tiny Transfer · smoke

- File: [`2026-05-31_wp-joi-model-depot-himo-mediated-transfer-smoke.md`](./2026-05-31_wp-joi-model-depot-himo-mediated-transfer-smoke.md)
- WP: `WP-JOI-MODEL-DEPOT-HIMO-MEDIATED-TINY-TRANSFER-SMOKE-01`
- Canonical baseline: `6920b89` (`docs(ops): add Win11 model depot OPC runbook`)
- Executing worker: Win11 · Codex → WSL2 → HIMO-KL-JOI → OPC
- Canonical source: HIMO-KL-JOI VPS
- Status: `Historical · Smoke Evidence · Non-frozen`
- Summary: `sshleifer/tiny-gpt2` tiny smoke model transferred from `K:\JOI_MODEL_DEPOT` / WSL2 source to OPC smoke target via HIMO-mediated tar stream; OPC target size `4.7M`, file count `21`, SHA256 `pass`; HIMO did not land model/tar files; no OPC inference/training, no token/login, no private key read/copy, no Git binary/model artifact.

### 2026-05-28 · WP-A5 Full Rehearsal · standard

- File: [`2026-05-28_wp-a5-full-rehearsal_standard.md`](./2026-05-28_wp-a5-full-rehearsal_standard.md)
- WP: `WP-A5-FULL-REHEARSAL-IMPLEMENT`
- Canonical baseline: `92a36ed` (`docs(governance): add Joi session bootstrap context`)
- Executing worker: MacBook Pro · Codex + HIMO-KL-JOI · Opus 4.7
- Canonical source: HIMO-KL-JOI VPS
- Status: `Historical · Verify Evidence · Non-frozen`
- Summary: 5 owner-authorized single sends to `/api/dev/roadshow/signal`（approach_screen / long_silence / fast_speech / fragile_memory / leaving_frame）通过 SSH tunnel `7777 ↔ 8891`；每条 OBSERVED_IN_HISTORY；`/history` count=5 / `apple_bridge` count=5 / `/latest` = `leaving_frame`；page-read latency 43–63 s（preflight.checked_at − history[i].timestampMs，含 emit→ingest→ring buffer→/history→fetch 全链路，非 SLA / 非纯网络 RTT）；Debug Console visual check 通过；himo-tui `--target --once` 7 panel 渲染、latency 绿带、READ-ONLY banner 在场；tunnel verified-up-then-closed；零 repo 改动、零 commit / push（rehearsal 期间）、零 runtime restart、零 OPC / Walla WEM / Google Drive direct edit；本 record 由 Rehearsal Operator Phase 1 client-side scrubber 自动扫描后由 Owner 复制粘贴入 chat、由本 WP-A5-FULL-REHEARSAL-RECORD-LANDING 在 HIMO-KL-JOI canonical 落盘。

### 2026-05-28 · WP-A4 Round 3 · Apple Bridge

- File: [`2026-05-28_wp-a4-round3-apple-bridge.md`](./2026-05-28_wp-a4-round3-apple-bridge.md)
- WP: `WP-A4-ROUND-3-APPLE-BRIDGE`
- Canonical baseline: `23487b1` (`chore(release): roll changelog to v0.17.0`)
- Executing worker: MacBook Pro · Codex
- Canonical source: HIMO-KL-JOI VPS
- Status: `Historical · Verify Evidence · Non-frozen`
- Summary: 5 owner-authorized single sends to `/api/dev/roadshow/signal`（approach_screen / long_silence / fast_speech / fragile_memory / leaving_frame）通过 SSH tunnel `7777 ↔ 8891`；每条 202 Accepted；`/history` count=5 / `apple_bridge` count=5 / `latest = leaving_frame`；Debug Console visual check 通过；tunnel 关闭；零 repo 改动、零 commit、零 push、零 runtime restart。

### 2026-05-26 · WP-A4 Round 2 · Roadshow Session Verify · _pre-MTRS sibling_

- File: [`../49_WP-A4_Round2_Roadshow_Session_Verify_zh.md`](../49_WP-A4_Round2_Roadshow_Session_Verify_zh.md)
- WP: `WP-A4-ROUND-2-ROADSHOW-SESSION-VERIFY`
- Canonical baseline at the time of archival: `ca166ca`（详见该文 Front-matter）
- Status: Historical · Verify Evidence · Non-frozen
- 备注：归档于 MTRS 章程之前，**保持字节等价**；未来不会迁移到本目录、不会重复归档。

### 2026-05-25 · WP-A4 Round 1 · Apple Bridge Sync Handoff · _pre-MTRS sibling_

- File: [`../48_WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md`](../48_WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md)
- WP: `WP-A4-APPLE-BRIDGE-ROADSHOW-SYNC-HANDOFF`
- Canonical baseline at the time of archival: `e7f5a25`（详见该文 Front-matter）
- Status: Historical · Sync Handoff · Non-frozen
- 备注：归档于 MTRS 章程之前，**保持字节等价**；未来不会迁移到本目录、不会重复归档。

---

## §4. 不声明 / Non-claims

本 README：

- **未**授权任何 capture / camera / mic / 真实用户数据 / 训练数据 / 生产部署
- **未**预占任何 DEC 编号；不冒充 DEC
- **未**修改 runtime contract / `RoadshowSignal` schema / WebSocket protocol / Unity-facing contract
- **未**新增 npm dependency / HTTP endpoint / WebSocket endpoint
- **未**触 frozen docs（`Docs/00_*` ~ `Docs/26_*`）
- **未**触 frozen-exception ledger / OPC container / Walla WEM untracked report / Google Drive mirror direct edit
- **未**预排除 "Multi-Turn Roadshow Session" 录制方向；该方向若启动必须独立 DEC（参考章程 §2）

---

## §5. Cross-references / 交叉引用

- 章程 / Charter: [`Docs/51_Manual_Test_Record_System_zh.md`](../51_Manual_Test_Record_System_zh.md)（含 §13.1 endpoint 授权时序）
- 治理依据 / Governance:
  - `Docs/00_SOURCE_OF_TRUTH.md`
  - `DECISION_LOG.md` DEC-075 / DEC-076 / DEC-077
  - `DECISION_LOG.md` DEC-078（MTRS File Writer endpoint authorization；endpoint 默认禁用、不自动 commit / push、不自动 update 本 README / `CHANGELOG.md` / `WORKING_ON.md` 任一字节）
  - `.cursor/rules/macbook-pro-codex-policy.mdc`
- 自动化测试治理（互补）/ Complementary:
  - `tests/README.md`
  - `scripts/joi-after-action-gate.sh`
- 数据红线 / Data redlines:
  - `Docs/39_HIMO_Data_Governance_and_Collection_Readiness.md`
  - `Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md`

---

> **README 结束** / End of README
