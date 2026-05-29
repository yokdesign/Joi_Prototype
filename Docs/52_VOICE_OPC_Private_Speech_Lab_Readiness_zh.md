# Doc 52 — Joi Private Speech Lab / OPC Readiness
# Joi 私有语音实验室 / OPC 就绪评估

| 字段 / Field | 值 / Value |
| --- | --- |
| Document ID | Doc 52 |
| Status | Operational · Readiness Report · Non-frozen |
| Work Package | `WP-VOICE-OPC-01-PRIVATE-SPEECH-LAB-READINESS` |
| Baseline | `6b813bd` (`chore(release): roll changelog to v0.19.0`) |
| Date | 2026-05-29（UTC+8） |
| Execution side | Win11 / Cursor / Codex GPT-5.5 via Remote SSH to HIMO-KL-JOI |
| Canonical repo | HIMO-KL-JOI VPS `/home/agent/Joi_Prototype` |
| OPC target | `root@111.47.157.18 -p 61268` via HIMO-KL-JOI jump path only |
| SSH key path | `/home/agent/.ssh/opc/himo_to_opc_4x4090_ed25519` (path only; never print key content) |
| Superseded target | `root@172.16.10.28 -p 31352` is historical / superseded and must not be used for current work |
| Does NOT | train models; download model weights; use vendor API keys; process real user audio; touch Joi runtime; modify runtime contract; expose public ports |

---

## 0. One-line Summary

Joi Private Speech Lab is a **private speech-model evaluation lane** for TTS / ASR candidates that may run on OPC 4x4090 compute, while keeping HIMO Core Runtime, Roadshow, MTRS, TUI, Unity-facing contracts, and real-user data boundaries unchanged.

Current OPC status after WP-VOICE-OPC-02: **SSH OK / GPU visible / Docker absent / HuggingFace timeout / ModelScope OK**. HIMO-KL-JOI reaches OPC at `root@111.47.157.18 -p 61268` using the Owner-provided key path. No container was started, no model was downloaded, no training was run, and no OPC production configuration was modified.

---

## 1. Project Goal

The goal is to prepare a minimal, governed lab lane for answering one product question:

> Can private TTS / ASR inference materially improve Joi's Chinese voice presence without weakening data governance or coupling unstable compute into the production runtime?

This lab is about **evidence before integration**. It should measure voice quality, latency, GPU cost, model complexity, licensing, and operational risk before any provider adapter or runtime wiring is proposed.

---

## 2. Current Repo Voice Capability Map

Current repo state at baseline `6b813bd`:

| Area | Current capability | Notes |
| --- | --- | --- |
| Provider abstraction | `src/providers/interfaces.ts` defines ASR / LLM / TTS provider interfaces | Frozen path; not touched by this WP |
| ASR | `MockASRProvider` only for runtime startup; text injection path is used heavily | No private ASR adapter yet |
| TTS runtime | `MockTTSProvider` plus `OpenRouterTtsProbeProvider` | Probe preserves text-chunk contract; audio dumped to `artifacts/tts-audio/` for evaluation |
| TTS shootout | `tools/tts-shootout/` exists | Vendor harness for OpenAI/OpenRouter, MiniMax, Fish, Volcengine; synthetic-only corpus; no runtime integration |
| Audio playback | `/audio/tts-audio/<sessionId>/<filename>` debug route exists | Serves local TTS artifacts with path guards |
| Voice lab | Not present before this WP | This WP adds `tools/voice-lab/` as read-only readiness tooling |
| Voice stack DEC | No private speech lab DEC yet | A future adapter/runtime integration would require DEC |
| Vendor keys | Existing shootout real runs require owner-managed vendor keys | This WP uses no vendor API key and performs no vendor call |
| Runtime default | Should remain mock/provider-probe based | No private lab model should be wired into runtime in this WP |

---

## 3. OPC Access Path and Readiness Result

Access path is locked as:

```text
Win11 / Cursor / Codex
  -> Remote SSH to HIMO-KL-JOI
  -> SSH from HIMO-KL-JOI to OPC 4x4090 container
     root@111.47.157.18 -p 61268
     -i /home/agent/.ssh/opc/himo_to_opc_4x4090_ed25519
```

The key path may be referenced for execution, but key content must never be read or printed. This WP did **not** try to connect to OPC directly from Win11.

Historical note: the earlier endpoint `root@172.16.10.28 -p 31352` returned `BLOCKED_BY_SSH_TIMEOUT` and is now superseded. Current work must use `root@111.47.157.18 -p 61268`.


### 3.0 Current readiness result from WP-VOICE-OPC-02

| Check | Status | Evidence |
| --- | --- | --- |
| TCP | `OK` | HIMO-KL-JOI can reach `111.47.157.18:61268` |
| SSH | `OK` | Owner-provided key path `/home/agent/.ssh/opc/himo_to_opc_4x4090_ed25519` |
| OPC hostname | `notebook-20260520-172330-fa8c-7c6d87f895-9kxrg` | SSH read-only probe |
| OPC user | `root` | SSH read-only probe |
| OS kernel | Ubuntu kernel `6.8.0-111-generic` | `uname -a` |
| GPU | `4 x NVIDIA GeForce RTX 4090` | `nvidia-smi` |
| VRAM | `24564 MiB` each | `nvidia-smi` |
| Driver | `595.71.05` | `nvidia-smi` |
| CUDA | `13.2` | `nvidia-smi` CUDA version |
| GPU state | idle; no running GPU processes | `nvidia-smi` process table |
| Python | `3.8.10` | `python3 --version` |
| pip | `20.0.2` | `pip --version` |
| Docker | `UNAVAILABLE` | `docker: command not found` |
| Container smoke | `BLOCKED_BY_DOCKER_ABSENCE` | No Docker command; no image list; no container run |
| Root overlay | `7.0T` total, `6.5T` available | `df -h` |
| NFS mounts | `8.7T` total, `1.6T` available | `df -h` |
| Memory | `251Gi` total, `243Gi` available | `free -h` |
| Swap | `0B` | `free -h` |
| Interface | `eth0` at `172.18.139.39/32` | `ip addr` |
| HuggingFace | `WARN_TIMEOUT` | `curl -I --max-time 10 https://huggingface.co` timed out |
| ModelScope | `OK_HTTP_200` | `curl -I --max-time 10 https://modelscope.cn` returned 200 |

Operational implications:

- Benchmark planning should be non-Docker first unless a future WP explicitly installs or exposes a container runtime.
- Model acquisition should be ModelScope-first because HuggingFace direct egress timed out while ModelScope returned HTTP 200.
- The environment has enough visible GPU and memory for inference benchmarking, but dependency isolation must be designed before any install.
- Do not `pip install` into global Python unless a later Owner-authorized WP explicitly approves it.
- A future setup plan should evaluate venv, conda, micromamba, or a provider-managed image path without polluting system Python.

### 3.1 Historical superseded-address commands run

```bash
ssh -p 31352 \
  -o BatchMode=yes \
  -o ConnectTimeout=8 \
  -o StrictHostKeyChecking=accept-new \
  root@172.16.10.28 'hostname && whoami && uname -a'
```

Observed result:

```text
ssh: connect to host 172.16.10.28 port 31352: Connection timed out
```

Additional non-mutating route/TCP check from HIMO-KL-JOI:

```text
ip route get 172.16.10.28
172.16.10.28 via 108.165.177.1 dev eth0 src 108.165.177.182 uid 1000

tcp probe to 172.16.10.28:31352: tcp_timeout_or_closed
```

### 3.2 Historical superseded-address readiness status

| Check | Status | Evidence |
| --- | --- | --- |
| HIMO-KL-JOI -> OPC route | `ROUTE_PRESENT` | `ip route get` returns a route via `eth0` |
| HIMO-KL-JOI -> OPC SSH | `BLOCKED_BY_SSH_TIMEOUT` | SSH port `31352` timed out |
| OPC identity | `UNKNOWN` | SSH did not connect |
| GPU / CUDA | `UNKNOWN` | `nvidia-smi` could not run |
| Docker | `UNKNOWN` | SSH did not connect |
| Disk / memory | `UNKNOWN` | SSH did not connect |
| Network egress | `UNKNOWN` | SSH did not connect |
| Container smoke | `NOT_RUN` | No existing image list available; no docker run attempted |

### 3.3 Historical owner input that unblocked SSH

This historical blocker was resolved by Owner. Current access uses `root@111.47.157.18 -p 61268` and key path `/home/agent/.ssh/opc/himo_to_opc_4x4090_ed25519`. The old questions are preserved only as historical context:

- OPC container is powered on and reachable from HIMO-KL-JOI network path.
- `172.16.10.28:31352` is still the correct internal SSH endpoint.
- HIMO-KL-JOI is on the required VPN / route for this private address range.
- Root SSH auth is expected to use an already-installed key on HIMO-KL-JOI, not a new key.
- The OPC provider has not changed SSH port, ACL, or source-IP allowlist.

No firewall, SSH config, private key, or OPC system setting was changed in this WP.

---

## 4. OPC Role in the Joi Voice Roadmap

OPC should be treated as an **external compute target for offline voice experiments**, not as a production dependency.

Appropriate role:

- Run private TTS / ASR inference benchmarks.
- Compare latency, VRAM, Chinese prosody, emotional fit, and deployment complexity.
- Test small-scale adaptation only with synthetic or explicitly consented voice samples.
- Produce evaluation records that may inform a later DEC.

Inappropriate role now:

- Hosting HIMO Core Runtime.
- Directly serving production Joi traffic.
- Receiving real user audio or real chat transcripts.
- Building training datasets.
- Performing unauthorized voice clone.
- Acting as a public callback target.

---

## 5. TTS vs ASR Priority

Recommendation: **TTS first, ASR second**. The first phase should be a TTS synthetic sample benchmark; ASR should follow as an offline benchmark. Fine-tuning and runtime adapters are deferred.

Reasoning:

1. Current product bottleneck is GAP-07: Chinese emotional TTS ceiling caps perceived presence and caring signal.
2. ASR is important, but current demo and benchmark loops can continue through text injection / mock ASR while voice quality is evaluated.
3. TTS quality directly affects Unity / Avatar believability and roadshow presence.
4. ASR can enter once the lab proves it can handle model cache, GPU scheduling, and repeatable benchmark logging.

Priority order:

| Priority | Track | Why |
| --- | --- | --- |
| P0 | TTS private inference benchmark | Directly addresses Joi voice presence |
| P1 | ASR offline benchmark | Needed for future full-duplex realism |
| P2 | Streaming TTS / ASR latency pressure test | Only after basic offline quality gates pass |
| P3 | Small-scale fine-tune feasibility | Deferred until consent, storage, and dependency boundaries exist |
| P4 | Adapter design | Deferred; likely DEC after benchmark evidence |

---

## 6. First-round Model Candidates

Because HuggingFace direct egress timed out and ModelScope returned HTTP 200, first-pass planning should prioritize models obtainable through ModelScope or already-local assets. No model download is authorized by this document.

### 6.1 TTS candidates

| Candidate | Why include | First-pass task |
| --- | --- | --- |
| CosyVoice / CosyVoice2 | Strong Chinese ecosystem; likely relevant for emotional Mandarin | Synthetic Chinese corpus generation + latency |
| F5-TTS | Modern open-source voice synthesis baseline | Naturalness / prosody comparison |
| GPT-SoVITS | Popular adaptation pipeline; useful to understand voice adaptation complexity | Small synthetic adaptation feasibility only |
| OpenVoice | Voice style transfer / cloning-adjacent capability; must be governance-gated | Evaluate only with authorized synthetic/public-safe samples |
| Existing vendor harness baseline | OpenAI/OpenRouter, MiniMax, Fish, Volcengine already represented in `tools/tts-shootout/` | Compare private vs commercial evidence |

### 6.2 ASR candidates

| Candidate | Why include | First-pass task |
| --- | --- | --- |
| SenseVoice | Strong Chinese speech recognition candidate | Mandarin short-utterance accuracy / latency |
| faster-whisper | Practical Whisper deployment path | Baseline ASR quality and throughput |
| FunASR | Chinese ASR ecosystem candidate | Compare latency / punctuation / robustness |
| Whisper | Stable general baseline | Reference quality only |

---

## 7. Benchmark Metrics

Required metrics for every voice lab run:

| Metric | Applies to | Notes |
| --- | --- | --- |
| model_source | TTS / ASR | ModelScope / HuggingFace / local / vendor baseline |
| docker_required | TTS / ASR | Must be explicit because current OPC has no Docker |
| python_env_requirement | TTS / ASR | venv / conda / micromamba / system Python; avoid global pollution |
| latency_first_audio_ms | TTS | If streaming is supported |
| latency_full_audio_ms | TTS | Time to complete audio file |
| realtime_factor | TTS / ASR | Audio duration divided by processing time |
| vram_peak_gb | TTS / ASR | From `nvidia-smi` sampling or framework report |
| gpu_count_used | TTS / ASR | Single vs multi GPU |
| subjective_presence_score | TTS | Joi-specific 0-5 score |
| emotional_fit | TTS | Whether voice matches target affect |
| chinese_quality | TTS / ASR | Mandarin pronunciation / recognition quality |
| streaming_support | TTS / ASR | True streaming vs batch-only |
| deployment_complexity | TTS / ASR | Setup and runtime maintenance cost |
| license_risk | TTS / ASR | Commercial / research / unclear |
| data_governance_risk | TTS / ASR | Whether samples, cache, logs, or outputs create governance pressure |

---

## 8. Data Governance Rules

Hard rules for Private Speech Lab:

- No real user audio.
- No real user transcript.
- No camera / mic / raw sensor capture.
- No AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit access.
- No unauthorized voice clone.
- No vendor API key in repo, logs, docs, or shell output.
- No binary audio committed to Git.
- No `.wav`, `.mp3`, `.flac`, or `.m4a` in Git.
- No model weights committed to Git.
- No `.pt`, `.pth`, `.safetensors`, `.onnx`, `.ckpt`, `.bin`, or `.gguf` in Git.
- No dataset in Git.
- No training on real user voice.
- Consent is required before any non-synthetic voice sample is used.
- Real user voice, voice clone, speaker adaptation, runtime integration, public endpoint exposure, or model-weight download triggers a future DEC or explicit Owner kickoff.
- No production telemetry.
- No Google Drive direct edit.
- No public endpoint exposure.

Allowed for first-round lab:

- Synthetic text prompts authored for evaluation.
- Public-domain or explicitly licensed sample material, only after Owner approval.
- Small synthetic audio fixtures stored outside Git.
- Aggregate evaluation tables committed as Markdown, if they contain no binary media, no secrets, and no real-user data.

---

## 9. Directory Recommendations

### 9.1 In-repo directories

```text
tools/voice-lab/
  README.md
  opc_readiness_check.sh
  voice_lab_eval_matrix.template.md
  voice_sample_policy.template.md
```

In-repo files must remain text-only. No audio files, model checkpoints, virtualenv, cache, Docker layer, or binary artifact belongs in Git.

### 9.2 Out-of-repo OPC directories

Recommended shape on OPC after a future Owner-authorized setup WP:

```text
/opc/joi-voice-lab/
  models/          # model weights / caches, outside Git
  datasets/        # synthetic or consented-only samples, outside Git
  outputs/         # generated audio / ASR outputs, outside Git
  evals/           # CSV/JSONL/Markdown evaluation summaries
  logs/            # command logs with secret redaction rules
  envs/            # venv / conda / micromamba environments, if authorized
```

If the OPC provider requires a different persistent volume, use the provider-designated path. Do not write into unknown production paths.

---

## 10. HIMO Core Runtime Boundary

Current boundary:

- HIMO Core Runtime remains mock/provider-boundary based.
- Private Speech Lab does not connect to runtime.
- No runtime endpoint, WebSocket schema, provider contract, or audio route changes are authorized.
- No roadshow signal, Apple Bridge emitter call, runtime restart, camera, mic, or sensor access is involved.

Future adapter boundary:

- A private TTS provider adapter would require a separate WP and likely a DEC if it changes runtime behavior, deployment contract, endpoint schema, streaming transport, or data flow.
- A private ASR provider adapter would require an even stricter data-flow review because ASR can ingest user voice.
- Unity presence-layer work should consume benchmark evidence first; it should not depend on OPC availability.

## 10. Model Weight Policy

- Model weights stay outside Git.
- Model caches stay outside Git.
- No `.pt`, `.pth`, `.safetensors`, `.onnx`, `.ckpt`, `.bin`, `.gguf`, `.wav`, `.mp3`, `.flac`, `.m4a`, `.mp4`, or large binary artifact is committed.
- Downloading any model weight requires a future WP with explicit Owner authorization.
- License and redistribution terms must be captured before any benchmark result is promoted.

---

## 11. Logs, MTRS, and Voice Eval Records

MTRS is for manual execution evidence. Voice Lab should use a separate text-only record style unless Owner chooses to fold it into MTRS later.

Recommended approach:

- Use `tools/voice-lab/voice_lab_eval_matrix.template.md` for benchmark summaries.
- Store raw audio outputs outside Git.
- Commit only aggregate Markdown summaries after redaction.
- If a manual OPC smoke is run, record it as a Voice Eval Record or MTRS-like record with explicit non-claims.
- Never attach binary media to Git.

A future `Docs/Manual_Test_Records` entry may be appropriate for a manual readiness smoke, but single voice benchmark runs should likely live under a future `Docs/Voice_Eval_Records/` only after a charter or DEC.

---

## 12. Adapter Boundary with HIMO Core Runtime

This WP does **not** add a provider adapter.

Future adapter work, if justified, should follow this boundary:

- Keep `src/providers/interfaces.ts` unchanged unless a DEC explicitly authorizes a frozen-interface change.
- Add any private provider behind existing `StreamingTTSProvider` / `StreamingASRProvider` contracts where possible.
- Keep binary audio transport out of WebSocket contract unless a new DEC opens that surface.
- Keep `src/types.ts`, `ServerMessage`, Unity-facing contracts, RoadshowSignal schema, and MTRS endpoints unchanged unless DEC-authorized.
- Preserve provider failure fallback and mock-provider defaults.

Recommendation: **no runtime adapter until at least one private TTS candidate beats the current commercial/vendor baseline on quality and has a credible latency/deployment story.**

---

## 13. DEC Assessment

This WP does not require a DEC because it only adds non-frozen operational docs and read-only tooling under `tools/voice-lab/`.

A future DEC is required before any of the following:

- New runtime provider adapter under `src/providers/**`.
- Any frozen path change.
- Any WebSocket / endpoint / schema / Unity-facing contract change.
- Any model weight download into a managed project path.
- Any real user audio, consent workflow, or voice sample dataset.
- Any OPC -> Joi runtime wiring.
- Any public endpoint, callback, or long-running service.
- Any dependency addition.

---

## 14. Next WP Recommendations

Recommended next WP: `WP-VOICE-OPC-03-TTS-ASR-BENCHMARK-PLAN`.

That WP should be non-Docker, ModelScope-first, synthetic-only, and should not download models or install dependencies until Owner explicitly authorizes a specific model, path, and environment isolation policy.

| WP | Purpose | DEC? | Preconditions |
| --- | --- | --- | --- |
| `WP-VOICE-OPC-03-TTS-ASR-BENCHMARK-PLAN` | Plan candidates, model-source checks, metrics, storage, and environment isolation | No, if metadata / planning only | Owner kickoff |
| `WP-VOICE-TTS-01-SYNTHETIC-CORPUS-V2` | Expand synthetic Chinese presence corpus for private/commercial TTS comparison | No, if text-only synthetic | Owner approves prompt scope |
| `WP-VOICE-TTS-02-PRIVATE-TTS-BENCHMARK` | Benchmark CosyVoice2 / F5-TTS / GPT-SoVITS / OpenVoice on OPC | Maybe, if downloading weights or installing dependencies | OPC storage + env policy |
| `WP-VOICE-ASR-01-PRIVATE-ASR-BENCHMARK` | Benchmark SenseVoice / faster-whisper / FunASR / Whisper | Maybe, if downloading weights or datasets | Synthetic/public audio policy |
| `WP-VOICE-GOV-01-VOICE-EVAL-RECORD-CHARTER` | Define text-only Voice Eval Record format | No or light DEC depending scope | Owner decides MTRS vs new folder |
| `WP-VOICE-ADAPTER-DEC-01` | Authorize private TTS/ASR adapter design | Yes | Benchmark evidence exists |

---

## 15. Non-claims

This document does not authorize:

- model download;
- model training;
- Docker install or docker pull;
- dependency install;
- global Python modification;
- real user voice processing;
- unauthorized voice clone;
- vendor API use;
- runtime integration;
- runtime restart;
- roadshow signal emission;
- Apple Bridge emitter send;
- public endpoint exposure;
- Google Drive direct edit;
- `Docs/DOC_MANIFEST.json` registration;
- DECISION_LOG change;
- changes to `src/**`, `public/**`, `tests/**`, package files, tsconfig, or frozen Docs 00-26.

Readiness claims are limited to the WP-VOICE-OPC-02 probe: SSH OK, 4 x RTX 4090 visible, Driver 595.71.05, CUDA 13.2, Docker absent, HuggingFace timeout, and ModelScope HTTP 200.

---

## 16. Cross-references

- `Docs/47_OPC_4x4090_Private_Inference_Readiness_Assessment.md`
- `Docs/39_HIMO_Data_Governance_and_Collection_Readiness.md`
- `Docs/28_Phase2_P0_Runtime_Gaps.md` GAP-07
- `tools/tts-shootout/README.md`
- `tools/tts-shootout/listener-guide.md`
- `Docs/CURRENT_CONTEXT.md` §3 red lines
- `WORKING_ON.md` PLAN-02 follow-ups

## Next WP Recommendation

Recommended next WP: `WP-VOICE-OPC-03-TTS-ASR-BENCHMARK-PLAN`. It should be non-Docker, ModelScope-first, synthetic-only, and should not download models or install dependencies until Owner explicitly authorizes a specific environment and storage policy.
