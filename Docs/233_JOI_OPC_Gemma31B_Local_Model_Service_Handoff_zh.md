# JOI OPC Gemma-4-31B Local Model Service Handoff

WP: `WP-JOI-OPC-GEMMA31B-LOCAL-MODEL-SERVICE-HANDOFF-01`

Status: REVIEW READY / NO_COMMIT

状态：REVIEW READY / NO_COMMIT

Scope: docs-only service handoff. This document records an already deployed experimental local model candidate service. It does not authorize JOI runtime integration, provider replacement, public exposure, roadshow use, or production use.

范围：仅文档交接。本文件记录一个已经部署完成的实验性本地模型候选服务；它不授权 JOI runtime integration、provider replacement、public exposure、roadshow use 或 production use。

## 1. Status / 状态

This is an experimental local model service deployed on OPC for persona/model evaluation and private local LLM experiments.

这是一个部署在 OPC 上的实验性本地模型服务，用于 persona/model evaluation 与 private local LLM experiments。

It is not public. It is not the canonical JOI runtime provider. It is not production-approved. It is not roadshow-approved. It is not approved to replace Claude or the current real LLM provider, and it is not approved for main voice runtime integration in this WP.

它不是公开服务，不是 JOI runtime 的 canonical provider，不具备 production approval，也不具备 roadshow approval。本 WP 不批准它替换 Claude 或当前真实 LLM provider，也不批准它接入主 voice runtime。

## 2. Deployment summary / 部署摘要

Owner-provided deployment facts are listed below.

Owner 提供的部署事实如下。

- Service / 服务：`llama-server`
- Model / 模型：`gemma-4-31b-jang-crack-Q8_0`
- Model path / 模型路径：`/data/joi-voice-lab/models/Gemma-4-31B-JANG_4M-CRACK-GGUF/gemma-4-31b-jang-crack-Q8_0-00001-of-00009.gguf`
- OPC listen address / OPC 监听地址：`127.0.0.1:8088`
- Public exposure / 公网暴露：none; localhost only / 无，仅 localhost
- Win11 / Cherry Studio access / Win11 与 Cherry Studio 访问地址：`http://127.0.0.1:18088/v1`
- tmux session / tmux 会话：`joi-gemma31b-llama-8088`
- Log path / 日志路径：`/data/joi-voice-lab/logs/gemma31b-llama-server.log`

Runtime parameters are also Owner-provided.

运行参数同样来自 Owner checkpoint。

- Physical GPU allocation / 物理 GPU 分配：GPU2 + GPU3
- Context / 上下文长度：`32768`
- KV cache / KV 缓存：`q8_0`
- Flash Attention：on / 开启
- GPU split / GPU 切分：`--split-mode layer --tensor-split 1,1`
- Reasoning / 思考模式：off；this is more suitable for normal Cherry Studio chat output / 更适合 Cherry Studio 的普通聊天输出

## 3. Access paths / 访问路径

OPC local endpoint:

OPC 本机 endpoint：

```text
http://127.0.0.1:8088/v1
```

Win11 tunnel endpoint for Cherry Studio:

Cherry Studio 使用的 Win11 tunnel endpoint：

```text
http://127.0.0.1:18088/v1
```

Cherry Studio configuration:

Cherry Studio 配置：

```text
Provider: OpenAI Compatible
Base URL: http://127.0.0.1:18088/v1
API Key: sk-local
Model: gemma-4-31b-jang-crack-Q8_0
```

HIMO tunnel status, per Owner checkpoint: OK. The local health monitor was reported as `UP`.

根据 Owner checkpoint，HIMO tunnel 状态为 OK，本地 health monitor 报告为 `UP`。

## 4. Start / stop / restart notes / 启停与重启说明

Current management is tmux-based, not systemd-based.

当前管理方式基于 tmux，而不是 systemd。

The OPC container reports `systemd` as offline, so the Gemma service currently runs under tmux session `joi-gemma31b-llama-8088`. If the OPC container restarts, the tmux service must be manually restarted.

OPC container 中 `systemd` 为 offline，因此 Gemma 服务当前运行在 tmux session `joi-gemma31b-llama-8088`。如果 OPC container 重启，tmux service 需要手动恢复。

This WP does not restart the service and does not canonicalize an operational start/stop command. The exact start/restart command should be captured in a separate runbook WP before treating it as a repeatable operations procedure.

本 WP 不重启服务，也不 canonicalize 具体 start/stop 命令。在把它视为可重复运维流程之前，需要通过单独 runbook WP 固化精确 start/restart 命令。

Safe operational notes:

安全运维注意事项：

- Keep the service bound to `127.0.0.1:8088` only / 服务只应绑定 `127.0.0.1:8088`
- Do not expose the service publicly / 不得公开暴露服务
- Do not move it onto GPU0 or GPU1 without Owner authorization / 未经 Owner 授权不得迁移到 GPU0 或 GPU1
- Do not modify or kill existing ASR/TTS tunnels as part of Gemma operations / Gemma 操作不得修改或 kill 既有 ASR/TTS tunnels
- Use the tmux session name and log path above for read-only observation / 只读观察时使用上述 tmux session 与 log path

## 5. Health check procedure / 健康检查流程

Bounded read-only model listing:

有界只读模型列表检查：

```bash
curl -fsS --max-time 10 http://127.0.0.1:8088/v1/models
```

Bounded OpenAI-compatible smoke from the tunnel endpoint may use a tiny synthetic prompt that asks for `JOI_OK`. Do not use private user content and do not include secrets.

通过 tunnel endpoint 做 OpenAI-compatible smoke 时，可以使用只要求返回 `JOI_OK` 的极小 synthetic prompt。不要使用私人内容，也不要包含 secrets。

Expected high-level result:

预期高层结果：

- `/v1/models` returns `gemma-4-31b-jang-crack-Q8_0` / `/v1/models` 返回 `gemma-4-31b-jang-crack-Q8_0`
- Tiny chat smoke returns `JOI_OK` / 极小 chat smoke 返回 `JOI_OK`
- Local health monitor reports `UP` / 本地 health monitor 报告 `UP`

Owner-reported validation:

Owner 已报告的验证结果：

- OPC `/v1/models`: OK
- OPC chat smoke: returned `JOI_OK` / OPC chat smoke 返回 `JOI_OK`
- HIMO tunnel: OK, returned `JOI_OK` / HIMO tunnel OK，返回 `JOI_OK`
- Win11 local `127.0.0.1:18088`: OK, returned `JOI_OK` / Win11 本地 `127.0.0.1:18088` OK，返回 `JOI_OK`
- Local health monitor: `UP` / 本地 health monitor 为 `UP`

## 6. Resource allocation / 资源分配

Current GPU allocation reported by Owner:

Owner 报告的当前 GPU 分配：

- GPU0: TTS still uses about 5.1G; untouched / TTS 仍占用约 5.1G，未触碰
- GPU1: ASR still uses about 1.45G; untouched / ASR 仍占用约 1.45G，未触碰
- GPU2: Gemma uses about 17.3G / Gemma 占用约 17.3G
- GPU3: Gemma uses about 17.8G / Gemma 占用约 17.8G

This allocation should not be changed without Owner authorization. GPU0 and GPU1 remain reserved for the existing voice-provider lane unless a separate WP explicitly changes that assignment.

未经 Owner 授权不得改变此分配。除非单独 WP 明确改变分配，否则 GPU0 与 GPU1 继续保留给既有 voice-provider lane。

## 7. Safety / scope boundaries / 安全与范围边界

This WP is documentation only.

本 WP 仅限文档。

Do not expose Gemma publicly. Do not use it as a production provider. Do not use it for roadshow. Do not connect it to the main JOI runtime in this WP. Do not change provider routes, model routing, provider interfaces, or runtime contracts.

不得公开暴露 Gemma，不得把它作为 production provider，不得用于 roadshow。本 WP 不得把它接入主 JOI runtime，也不得改变 provider routes、model routing、provider interfaces 或 runtime contracts。

Do not modify ASR/TTS allocation. Do not kill, recreate, or clean persistent HIMO to OPC tunnels. Do not touch Walla WEM. Do not edit the Google Drive mirror. Do not modify `.env` or print secrets.

不得修改 ASR/TTS 分配，不得 kill、recreate 或 cleanup 持久 HIMO to OPC tunnels。不得触碰 Walla WEM，不得编辑 Google Drive mirror，不得修改 `.env` 或打印 secrets。

## 8. Product interpretation / 产品解释

This service is a candidate for persona/model evaluation and local/private LLM experiments.

该服务是 persona/model evaluation 与 local/private LLM experiments 的候选项。

It is not a realtime voice solution by itself. A complete JOI voice path still requires the existing JOI voice pipeline and evidence contracts.

它本身不是 realtime voice solution。完整 JOI voice path 仍需要既有 JOI voice pipeline 与 evidence contracts。

Required voice pipeline elements include:

所需 voice pipeline elements 包括：

- Speakable contract / 可朗读契约
- First speakable chunk / 首个可朗读语义块
- Streaming TTS / 流式 TTS
- Playback truth / 播放真值
- Prefix/continuation handoff / 前缀与 continuation handoff
- Barge-in/cancel / 打断与取消
- Prosody rendering / 韵律渲染

The local model may become useful as an evaluation candidate, but it does not replace the voice architecture or the current provider governance.

本地模型未来可能作为评估候选有用，但它不替代 voice architecture，也不替代当前 provider governance。

## 9. Known caveats / 已知 caveats

Known caveats are listed below.

已知 caveats 如下。

- The service is managed by tmux instead of systemd / 服务由 tmux 管理，不是 systemd
- Manual recovery is required after OPC container restart / OPC container 重启后需要手动恢复
- The model name contains non-standard markers such as `JANG` and `CRACK` / 模型名包含 `JANG`、`CRACK` 等非标准标记
- The model should be documented neutrally as an Owner-provided experimental local artifact / 该模型应中性记录为 Owner-provided experimental local artifact
- No licensing, provenance, or compliance claim is made here / 本文件不做 license、provenance 或 compliance 声明
- Separate provenance/licensing/compliance review is required before any production or roadshow use / 任何 production 或 roadshow 使用前都需要单独 provenance/licensing/compliance review
- No performance/persona evaluation has been completed yet / 尚未完成人格或模型表现评估
- No latency benchmark has been completed yet / 尚未完成 latency benchmark
- No JOI runtime integration has been completed or authorized by this WP / 本 WP 未完成也未授权 JOI runtime integration

## 10. Recommended follow-up WPs / 推荐后续 WP

Recommended follow-up WPs:

推荐后续 WP：

- `WP-JOI-VOICE-PERSONA-MODEL-CANDIDATE-EVAL-01`
- `WP-JOI-LOCAL-OPENAI-COMPATIBLE-LLM-PROVIDER-SPIKE-01`
- `WP-JOI-OPC-GEMMA31B-TMUX-SERVICE-RUNBOOK-01`, optional, to canonicalize exact start/stop/restart commands / 可选，用于固化精确启停重启命令

Keep these separate from `WP-JOI-FIRST-SPEAKABLE-CHUNK-EARLY-TTS-E2E-SMOKE-RERUN-AFTER-SERVER-TRUTH-FIX-02`.

这些 WP 应与 `WP-JOI-FIRST-SPEAKABLE-CHUNK-EARLY-TTS-E2E-SMOKE-RERUN-AFTER-SERVER-TRUTH-FIX-02` 保持分离。

## 11. Non-goals / 非目标

Non-goals for this handoff:

本交接的非目标：

- No runtime integration / 不做 runtime integration
- No provider replacement / 不替换 provider
- No voice E2E / 不跑 voice E2E
- No model quality judgment / 不做模型质量判断
- No benchmark claim / 不做 benchmark claim
- No public exposure / 不公开暴露
- No production approval / 不给 production approval
- No roadshow approval / 不给 roadshow approval

## 12. Current owner checkpoint / 当前 Owner checkpoint

Owner reports that Gemma-4-31B is deployed on OPC as `llama-server`, reachable locally on OPC at `127.0.0.1:8088` and from Win11 / Cherry Studio through `http://127.0.0.1:18088/v1`.

Owner 报告 Gemma-4-31B 已作为 `llama-server` 部署在 OPC：OPC 本机可通过 `127.0.0.1:8088` 访问，Win11 / Cherry Studio 可通过 `http://127.0.0.1:18088/v1` 访问。

The model is `gemma-4-31b-jang-crack-Q8_0`, loaded from the 9-shard GGUF path under `/data/joi-voice-lab/models/Gemma-4-31B-JANG_4M-CRACK-GGUF/`.

模型为 `gemma-4-31b-jang-crack-Q8_0`，从 `/data/joi-voice-lab/models/Gemma-4-31B-JANG_4M-CRACK-GGUF/` 下的 9-shard GGUF 路径加载。

The service runs in tmux session `joi-gemma31b-llama-8088`, writes logs to `/data/joi-voice-lab/logs/gemma31b-llama-server.log`, uses GPU2/GPU3, and has been smoke-tested through OPC, HIMO, and Win11 with `JOI_OK`.

服务运行在 tmux session `joi-gemma31b-llama-8088`，日志写入 `/data/joi-voice-lab/logs/gemma31b-llama-server.log`，使用 GPU2/GPU3，并已通过 OPC、HIMO 与 Win11 的 `JOI_OK` smoke。

The checkpoint is useful for local model evaluation only. It is not a runtime route, not canonical JOI model truth, and not an authorization to change JOI voice behavior.

该 checkpoint 仅用于本地模型评估；它不是 runtime route，不是 canonical JOI model truth，也不是改变 JOI voice behavior 的授权。
