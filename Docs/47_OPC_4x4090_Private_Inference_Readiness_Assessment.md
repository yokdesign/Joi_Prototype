# Doc 47 — OPC 4×4090 Private Inference Readiness Assessment
# OPC 4×4090 私有推理就绪评估

> 本文档评估 owner 通过 OPC（Origin Public Compute / 园区公共算力）
> 获得的 **4× RTX 4090 独占三个月免费** 资源对 HIMO Core Runtime /
> JOI 的可用性。它**不是 implementation**，**不是 vendor 选型**，
> **不是 production deployment 授权**；它只回答："这块算力能做什
> 么、不能做什么、什么时候才能接入主线"。
>
> This document assesses the usability of the **4× RTX 4090 dedicated
> for three free months** that the owner obtained via OPC (Origin
> Public Compute / on-campus shared compute), for HIMO Core Runtime
> / JOI. It is **not implementation**, **not vendor selection**,
> **not production deployment authorization**; it only answers
> "what this compute can / cannot do, and when it might be wired
> into the main line."

---

## Document Status

| Field | Value |
| --- | --- |
| Document ID | Doc 47 |
| Status | Operational · Infrastructure Readiness Assessment · Non-frozen · Not implementation approval |
| Baseline | `938153d`（HEAD / origin/main 在 ROUTE-A-TECHDEBT-01 Task 4 commit 之后的基线） |
| Date | 2026-05-25（UTC+8） |
| Author | Cursor / Opus 按 Owner Work Package ROUTE-A-TECHDEBT-01 Task 5 起草 |
| Scope | OPC 4×4090 算力对 HIMO Core Runtime / JOI 的 readiness 评估；面向 Owner + Opus + 可能未来参与 OPC 实机 PoC 的 worker |
| Audience | Owner / Cursor-Opus；未来可能扩展到 PoC worker（独立 DEC 授权后） |
| Does NOT | authorize migrating HIMO Core Runtime to OPC; authorize storing real-user data on OPC; authorize public callback from OPC; authorize OPC ↔ VPS production wiring; authorize training-dataset construction on OPC; authorize Apple capture; authorize camera / mic; authorize legal compliance claim; create a DEC; open any Doc 39 §15 readiness gate |
| 关系 / Relationship | 与 Doc 28 GAP-07（中文情感 TTS）/ Doc 44 Apple Bridge / Doc 39 数据治理 / Doc 45 §17 OPC 4x4090 readiness 段交叉引用；不替代任何其它文档 |
| Expiry / 失效条件 | (a) OPC 三个月免费窗口到期；(b) OPC 园区运营方变更网络 / 容器 / 数据出园规则；(c) GAP-07 vendor 选型完成（WP-A3）— §5 与 GAP-07 关系段需 owner 复审；(d) owner 决定接 HIMO runtime 主线（任一接入动作均需独立 DEC） |

---

## 0. Non-claims · 明示否定

本评估：

- ❌ **不**授权把 HIMO Core Runtime 主服务（VPS 上 `/home/agent/Joi_Prototype` 跑的 runtime）迁移到 OPC。
- ❌ **不**授权在 OPC 上存任何真实用户数据 / 真实音频 / 真实视频 /
  真实 face 数据 / 真实 GSR / 真实心率。
- ❌ **不**授权 OPC ↔ 公网回调（callback）；OPC 默认无公网入口假设。
- ❌ **不**授权 OPC 上构建 training dataset。
- ❌ **不**授权 OPC 上接真实 camera / mic / Apple framework。
- ❌ **不**授权 OPC ↔ JOI runtime 任何 production wiring；任一接入需
  独立 DEC（候选编号建议 DEC-074..076）。
- ❌ **不**取代 Doc 39 §15 14 项 readiness gate 中的任一项。
- ❌ **不**构成 PIPL / DSL / CSL / 生成式 AI 服务管理暂行办法 / GDPR
  合规结论。
- ❌ **不**预判 GAP-07 vendor 选型；OPC private deploy 仅作为
  **候选**之一，与 Fish commercial / Volcano / 其它 vendor 并列。
- ❌ **不**构成 OPC 园区运营方的合作协议 / SLA；本文档仅是单方面
  使用方评估。
- ❌ **不**主张 OPC 的物理 / 网络 / 数据治理满足 production-grade；
  任何 production 假设需 owner 独立法律 / 合规审查。

This assessment authorizes no main-line runtime migration, no
real-user data on OPC, no public-callback, no training-dataset
construction, no camera / mic access, no OPC-to-JOI production
wiring, no PIPL / DSL / CSL / GDPR claim. OPC is treated as a
**read-only-from-the-project-perspective private-inference candidate**
whose use requires fresh DEC(s) for any wiring.

---

## 1. OPC 资源当前事实 · OPC Resource Snapshot

```text
[OPC readiness thinking · 资源边界视角]
- 三个月免费窗口意味着时间窗有限；尽量在窗口内完成 PoC，不投入持久迁移
- 独占 4×4090 是机会但不是负担前提；不应让 HIMO 主线依赖 OPC 永久可用
- VPN-only 访问 + 园区数据不出 = 强治理约束，反过来也是天然的 D5 隔离
[End]
```

### 1.1 已知事实 / Known facts

| 字段 / Field | 取值 / Value | 来源 / Source |
| --- | --- | --- |
| GPU | 4× NVIDIA RTX 4090（独占） | owner 口头 + Doc 45 §17 |
| 时间窗 | 三个月免费独占（具体起止由 owner 与园区运营方约定） | owner |
| 访问方式 | VPN 内网；**不**默认公网可达 | owner |
| 数据治理 | 数据**留在园区**；不出园 | owner |
| Docker 支持 | **待确认 / 已部分确认**（PLAN-02-A 范围） | TBD |
| 公网回调 | **不可假设**（默认无 inbound 公网） | owner |
| 运营方 | 园区共享算力（owner 关系） | owner |
| 主线接入 | **不**默认接入 HIMO runtime | 本文档 |

### 1.2 推断 / 假设（**待 PLAN-02-A 在只读环境中确认**）

| 字段 / Field | 假设 / Hypothesis | 待确认方式 |
| --- | --- | --- |
| OS | 主流 Linux 发行版（Ubuntu 22.04 / 24.04 概率最高） | `lsb_release -a` |
| Driver / CUDA | NVIDIA driver ≥ 535；CUDA ≥ 12.x | `nvidia-smi` |
| Docker | Docker Engine + NVIDIA Container Toolkit | `docker version` + `docker run --gpus all` |
| 持久存储 | 容器外有 home / data 持久卷；容器内 ephemeral | `df -h` |
| 重启行为 | 重启后容器状态丢失，需 docker compose 重启 | owner 与运营方协商 |
| 多用户竞争 | 即便独占 4×4090，磁盘 / 网络 / 调度器仍可能共享 | `top` / `who` / `ps aux | grep -v <self>` |

> §1 facts are owner-asserted; §1 assumptions must be verified by
> PLAN-02-A's read-only smoke before any further sub-WP is launched.

---

## 2. 适合做什么 · What OPC Is Suitable For

```text
[OPC readiness thinking · 适用场景视角]
- 适合做"短期、隔离、可重跑、不出园"的 PoC
- 不适合做"长期、跨系统、依赖公网、要求 production SLA"的承载
- 最高价值是验证 vendor 公私部署的 latency / quality 差异
[End]
```

### 2.1 推荐 PoC 类别（与 owner / Doc 28 GAP-07 节奏对齐）

| # | PoC 类型 | 目标 | 与 HIMO 主线关系 |
| --- | --- | --- | --- |
| 1 | **Fish Speech / Fish Audio private deploy PoC** | 在 OPC 上跑 Fish Speech 私有部署版本，对比 commercial API 的中文情感 TTS 表现 | 候选 GAP-07-D；若优于 commercial，写入 DEC 候选 → 否则 deprecate |
| 2 | **CosyVoice / SenseVoice private deploy** | 对比开源中文 TTS / ASR 在 4090 上的 throughput / latency | 备选 GAP-07 vendor；可与 Fish PoC 并列评估 |
| 3 | **Qwen-Audio 小模型 inference** | 验证 audio-conditioned LLM 在私有部署下的可用性 | 远期 — 当前 HIMO 不消费 audio embedding；仅作为方向 |
| 4 | **ASR 私有部署 PoC** | Whisper / Paraformer / 其它中文 ASR 在 4090 上 batch + streaming | 远期 — 当前 ASR 走 OpenAI；OPC PoC 用于评估自建可行性 |
| 5 | **Vision offline inference PoC** | 视觉 model（如 CLIP / SAM / Vision LLM）的 throughput | 与 HIMO 主线**无关**；仅作为 Apple Bridge 未来 Phase 0 信号派生的**远期**参考（必须先 Doc 39 + 律师审查） |
| 6 | **Latency / Throughput tests** | 量化 4×4090 在 batch sizes / concurrency / context length 下的 RPS / tokens/s / first-token latency | 主线无关；为后续 vendor 选型提供数据 |
| 7 | **Private Inference Gateway Design** | 概念设计：若 future 接 JOI，OPC 在拓扑中的位置（gateway? adapter? cache?）— **仅文档，不实施** | 主线无关；仅设计 |

### 2.2 时间预算建议

- 三个月内：完成 PoC #1（Fish private） + #6（基础性能数据） + #7（gateway 设计文档）
- 三个月内**不**承诺：完成 #3 / #4 / #5；这些是远期方向
- 三个月窗口结束后：根据 PoC 结果，owner 决定是否续用 OPC、转 commercial、或暂停 PoC

---

## 3. 暂时不做什么 · What OPC Is Explicitly NOT For

```text
[OPC readiness thinking · 红线视角]
- 一切让 HIMO 主线依赖 OPC 的动作都违背三个月窗口现实
- 一切真实用户数据 / 公网回调 / 训练 dataset 都越过本文档非授权范围
[End]
```

| 类别 / Category | 禁止动作 |
| --- | --- |
| 主线运行时迁移 | ❌ 不把 HIMO Core Runtime（VPS 上 `/home/agent/Joi_Prototype` 跑的 Node runtime）迁移到 OPC |
| 真实用户数据 | ❌ 不在 OPC 存任何真实用户音频 / 视频 / 文本 / face / 心率 / GSR / session log |
| Production telemetry | ❌ 不把 OPC 接入 production telemetry pipeline；OPC PoC 自己的日志留在 OPC 园区内 |
| Training dataset | ❌ 不在 OPC 上构建 / 标注 / 上传任何 training dataset；training pipeline 在 Doc 39 §15 14 项 gate 全部关闭之前不存在 |
| 公网回调 | ❌ 不假设 OPC 有公网入口；不让 HIMO runtime 通过公网回调 OPC；任何回调需独立 DEC + 园区运营方书面同意 |
| Apple capture | ❌ 不在 OPC 上接真实 camera / mic / Apple framework；OPC 是 inference compute，不是 capture surface |
| Production SLA | ❌ 不基于"OPC 永远可用"做任何容量规划；三个月窗口结束 OPC 可能立即失联 |
| 跨园区数据出 | ❌ 不把 OPC 上任何数据（即便是 PoC 生成的 mp3 / 模型 weight cache）拷贝出园；任何出园需园区运营方授权 |
| 多租户 abuse | ❌ 即便独占 4×4090，也不把网络 / 磁盘 / CPU 用满；避免影响园区其它租户 |

---

## 4. Readiness Checklist · 接入前自检清单

```text
[OPC readiness thinking · checklist 视角]
- 顺序：硬件 → 驱动 → 容器 → 网络 → 数据 → 权限 → 合规
- 任一项 ⛔ 都不继续往下走
- 每项必须可命令验证或可文档查阅
[End]
```

### 4.1 硬件 / Hardware

- [ ] `nvidia-smi` 列出 4 张 RTX 4090，温度 / 功耗 / 显存正常
- [ ] `nvitop` 或 `nvidia-smi --query-gpu=...` 监控可读（每秒粒度）
- [ ] PCIe lane width 信息（`nvidia-smi -q | grep PCIe`）— 验证 ≥ x8 Gen4
- [ ] CPU `lscpu` — 核心数 / 频率与 4×4090 匹配（推荐 ≥ 32 核）
- [ ] RAM `free -h` — 推荐 ≥ 128 GB
- [ ] Disk `df -h` — 推荐 model cache ≥ 500 GB 可用 SSD

### 4.2 驱动与 CUDA / Driver and CUDA

- [ ] `nvidia-smi` 显示 driver 版本（推荐 ≥ 535.x）
- [ ] `nvcc --version` 或 `cat /usr/local/cuda/version.json`（推荐 CUDA ≥ 12.1）
- [ ] driver / CUDA 兼容性自检（参照 NVIDIA 兼容表）
- [ ] 若需 PyTorch ≥ 2.4 / vLLM / SGLang，确认对应 CUDA / cuDNN 已就位

### 4.3 容器 / Container

- [ ] `docker version` ≥ 24.x
- [ ] `docker info | grep -i runtime` 含 `nvidia`（NVIDIA Container Toolkit 已装）
- [ ] `docker run --gpus all --rm nvidia/cuda:12.4.0-base-ubuntu22.04 nvidia-smi` 成功
- [ ] `docker compose version`（推荐 v2.x）
- [ ] 容器持久卷策略：`docker volume ls` / bind mount 路径已知
- [ ] 重启后容器是否自动 up（`docker compose restart: always` 是否被园区允许）

### 4.4 模型缓存与磁盘 / Model cache and disk

- [ ] 模型缓存路径（推荐 `/data/models/` 或 OPC 园区规定的持久卷）
- [ ] HuggingFace cache (`HF_HOME` / `TRANSFORMERS_CACHE`) 已指向持久卷
- [ ] 磁盘 ≥ 500 GB free（typical Fish Speech / CosyVoice + 数十种 voice ckpt + 几个 LLM 私有部署）
- [ ] 是否限制磁盘配额（园区可能有 per-user quota）

### 4.5 网络 / Network

- [ ] VPN 配置已就位（owner 在本地能连进 OPC 园区）
- [ ] VPN 延迟基线（`ping <opc-internal-ip>`）— 期望 < 50 ms RTT
- [ ] OPC 园区内 DNS 是否可解析 huggingface.co / pypi.org / github.com
  （或需配 corporate proxy / mirror）
- [ ] 公网 egress 策略（默认允许 model download？需 proxy？需 mirror？）
- [ ] 园区**禁止**的出站目标（默认假设：任何用户 PII upload 路径都被禁）
- [ ] **不假设**任何 inbound 公网

### 4.6 持久化与重启 / Persistence and restart

- [ ] 容器重启后数据是否持久（取决于卷挂载）
- [ ] OPC 物理机重启策略（园区 maintenance 窗口、电源中断处理）
- [ ] 园区是否提供 systemd unit / cron 让 docker compose 在开机自动 up
- [ ] 模型缓存丢失风险评估（缓存丢失会导致 PoC 启动 30+ min 重新下载）

### 4.7 日志与监控 / Logs and monitoring

- [ ] 日志位置（容器内 stdout vs 容器外文件）
- [ ] 日志保留期（园区是否自动清理）
- [ ] 是否能装 `nvitop` / `gpustat` / `glances` 等监控（取决于 sudo / Docker 是否允许）
- [ ] 日志中**严禁**写入任何真实用户数据（即便是 PoC，也只用合成
  fixtures）

### 4.8 权限 / Permissions

- [ ] 用户类型（root / sudo / 非特权）
- [ ] Docker 用户组（`docker` 组成员）
- [ ] `nvidia-smi` 可执行（即便非 root）
- [ ] 园区是否提供独立 user / 共享 user

### 4.9 网络 egress 与数据出园 / Egress and data exfil

- [ ] 默认 egress 是否允许 outbound HTTPS
- [ ] 是否允许 outbound SSH（用于把 PoC 结果 push 回 owner 的 GitHub）
- [ ] 是否允许 model checkpoint download（HuggingFace / GitHub release）
- [ ] **不允许出园的内容**（owner 与园区运营方书面确认）：
  - 园区内生成的任何"非 PoC fixture"音频 / 视频
  - 任何含 PII 的字符串
  - 任何 production telemetry

### 4.10 公网回调假设 / Public callback assumption

- [ ] **明确确认**：默认无 inbound 公网；任何 webhook / callback 想法
  需独立 DEC + 园区运营方书面同意
- [ ] OPC ↔ JOI VPS 的通信方向：仅 OPC → 出站到 VPS（在园区允许时），
  反向（VPS → OPC）需另议

---

## 5. 与 GAP-07 的关系 · Relationship to GAP-07

```text
[OPC readiness thinking · vendor 选型视角]
- GAP-07 主线判断是中文情感 TTS vendor 选型；OPC 私有部署是候选之一，非默认胜出者
- commercial API（Fish / Volcano / OpenAI）若效果可接受，应优先（运维成本最低）
- private deploy 仅在 commercial 体验 / 价格 / 合规明显不足时启用
[End]
```

### 5.1 当前 GAP-07 决策路径

| 阶段 / Stage | 状态 / Status | OPC 介入点 |
| --- | --- | --- |
| GAP-07-A — harness `tools/tts-shootout/`（已 land 于 `0cc1194`） | 完成 | 无 — harness 跑在 owner local / VPS，不需要 GPU |
| WP-A2 — real vendor shootout（pending owner provide vendor API keys） | 排队中 | 无 — 跑 commercial API |
| WP-A3 — vendor selection + DEC-074 + adapter wiring | 排队中 | **决策点** — 如选 commercial vendor，OPC 无介入；如认为 commercial 不足，启动 OPC private deploy PoC |
| **WP-GAP-07-D**（候选名）— Fish Speech / CosyVoice private deploy PoC on OPC | 候选；未启动 | 仅在 WP-A3 评估后认为有必要时启动 |
| 真正接入 HIMO runtime | 远期；需独立 DEC | OPC 与 VPS 之间任何运行时连线都需独立 DEC + 园区运营方同意 |

### 5.2 决策树

```
WP-A2 完成（commercial vendor PoC 数据齐）
    │
    ▼
WP-A3 评审：commercial vendor 是否满足
  - 中文情感表达天花板（caring_signal_score ≥ 3.5）
  - 价格（每 1k tokens / 每秒 audio cost）
  - 合规（数据是否需要出境）
    │
    ├── YES → commercial adapter wiring；OPC 不介入
    │
    └── NO  → 启动 WP-GAP-07-D（OPC private deploy PoC）
              │
              ▼
              PoC 评估：private deploy 是否满足
                ├── YES → 再独立 DEC + Doc 39 §15 部分 gate 评估 + OPC ↔ JOI 接入设计
                └── NO  → 暂缓中文情感 TTS 选型；推迟 Pilot
```

### 5.3 OPC 不预判 vendor 选型

- OPC readiness 完成**不等于** vendor 选型完成
- 即便 OPC 上 Fish private 跑出极佳结果，也不能自动接入 HIMO；必须
  经 WP-GAP-07-D → DEC → 独立 adapter 实现 → 测试 → owner ack 流程

---

## 6. 与 Apple Bridge 的关系 · Relationship to Apple Bridge

```text
[OPC readiness thinking · 拓扑视角]
- Apple Bridge 只发送低维 RoadshowSignal；不发送 raw 音频 / 视频
- OPC 若未来参与多模态，应在"raw → 低维"链路的更上游做 private inference
- 但当前 Apple Bridge 与 OPC 完全无连线，且未来连线需穿过 Doc 39 gate
[End]
```

### 6.1 当前现状

- Apple Bridge emitter (`tools/apple-bridge/apple_bridge_emitter.mjs`)
  按 DEC-062 / DEC-063 只发 `RoadshowSignal` v1（9 分类字段 + confidence + timestampMs）
- emitter 不读 camera / mic / 任何 raw 数据
- OPC 与 Apple Bridge 之间**当前无任何连线**

### 6.2 未来若引入 OPC 参与（远期假设，需独立 DEC）

设想的拓扑（**仅作为远期方向，非授权**）：

```
[real camera / mic]      ── physically gated by Doc 39 §15 ──
                                                              │
                                                              ▼
                                          [private OPC inference layer]
                                                              │
                                                              ▼
                                          [low-dimensional signals only]
                                                              │
                                                              ▼
                                          [Apple Bridge emitter / HIMO runtime]
```

**严格条件**：

1. raw camera / mic 数据**不**进入 repo / Drive mirror / VPS — 仅
   在 owner 本地或 OPC 私有 inference 层内**生命周期受限地**存在
2. OPC 私有 inference 层只输出低维 RoadshowSignal 风格的 enum 信号
3. RoadshowSignal v1 schema 不被打破；新增字段需独立 DEC（DEC-076+）
4. 不绕过 Doc 39 §15 14 项 readiness gate 的任一项
5. 园区运营方书面同意 OPC 处理"派生自 owner 私人设备 raw capture"
   的数据（属 D5 / D6 类数据）

### 6.3 不允许的路径（绝对禁止）

- ❌ 让 raw camera / mic / face / gaze / depth 数据直接进 OPC（绕过
  owner 本地隔离）
- ❌ 让 Apple Bridge emitter 反向从 OPC 拉取 raw data 进入 HIMO
  runtime
- ❌ 在 OPC 上长期存任何 raw 数据（即便是合成）— PoC 完成后必须删除
- ❌ 把 OPC 上的任何输出（即便已 enum 化）直接写入 production
  telemetry pipeline

---

## 7. 风险 · Risks

```text
[OPC readiness thinking · 风险视角]
- 时间窗 / 网络 / 容器 / 数据出园 4 类风险最高
- 治理风险 ≥ 技术风险；先治理对齐再 PoC
[End]
```

| 编号 / # | 风险 / Risk | 严重度 / Severity | 缓解 / Mitigation |
| --- | --- | --- | --- |
| R1 | VPN 断线，PoC 中断 | P2 | 准备本地 reproduce 环境（macOS / Win11 单卡）作为退路；PoC 不依赖 OPC 永久可达 |
| R2 | 容器无法持久（重启即丢） | P1 | PLAN-02-A 阶段验证；若不持久，PoC 范围缩减到"短期 batch 跑分" |
| R3 | 模型缓存占满磁盘 | P2 | 设 `HF_HOME` 在大盘；定期 `du -sh` 检查；PoC 完成后清理 |
| R4 | 多用户资源竞争（即便独占 4×4090，磁盘 / 网络仍共享） | P2 | 监控 `iostat` / `iftop`；PoC 跑分时避开高峰；与园区运营方沟通时段 |
| R5 | 数据出园区限制 | P1 | PoC 结果（latency 数据 / 跑分 csv）需园区允许出园才能进 owner 笔记；若禁出，结果仅本地报告 |
| R6 | 无公网回调 | P1 | 接入 HIMO runtime 的设想被排除；OPC 永远是"出站到 VPS"或"完全本地"模式 |
| R7 | Driver / CUDA mismatch | P2 | PLAN-02-A 阶段验证；若不匹配，PoC 切换到 driver 兼容的 Docker image |
| R8 | 工具包不支持（如 Fish Speech 私有部署对 CUDA / cuDNN 有具体要求） | P2 | PoC 启动前先查 vendor 文档；若 OPC 不支持，PoC 跳过该 vendor |
| R9 | Secret / token 管理 | P1 | 所有 vendor / HuggingFace token 走 owner 私有 .env，**不**入 repo；OPC 容器内 .env 在 PoC 完成后销毁 |
| R10 | 合规边界不清 | P1 | 任何"看起来像 production 接入"的动作都先停下，回到 Doc 39 §15；本评估明确**不**做合规判断 |
| R11 | 三个月窗口结束 OPC 失联 | P2 | PoC 时间预算严格按三个月划分；任何主线依赖 OPC 的承诺一律拒绝 |
| R12 | 园区运营方运维窗口 / 政策变更 | P2 | 与运营方建立简单通信渠道；PoC 前 24h 与运营方对齐时间 |
| R13 | OPC 上 PoC 容器被其它 user 误操作 | P3 | 即便独占，容器名加 `joi-poc-` 前缀；与运营方沟通命名约定 |
| R14 | 公开演示意外泄露 OPC 路径信息 | P3 | 任何 demo / 录屏 / 截图前确认无 `<opc-internal-ip>` / VPN config 字符串可见 |

---

## 8. 下一步建议 · Next-Step Sub-WPs

```text
[OPC readiness thinking · 推进节奏视角]
- 拆 5 个独立小 WP，每个 ≤ 1 天 OPC 时间
- 任一 WP 完成后 owner ack；不连环触发
- 不预授权任一 WP；本文档只是"如果做的话怎么拆"
[End]
```

### 8.1 PLAN-02-A — 只读环境确认 / Read-only environment smoke

| 字段 / Field | 取值 / Value |
| --- | --- |
| 目标 | 验证 §4 readiness checklist 全部硬件 / 驱动 / 容器 / 网络 / 持久化条目；不装任何额外软件 |
| 输出 | 一份 `Tasks/DONE/PLAN-02-A-readiness.md` 实际值表格（脱敏，不含 IP / hostname） |
| 时间预算 | ≤ 2 小时 OPC 时间 |
| 前置依赖 | VPN 已配；owner 与园区运营方对齐时段 |
| 退出条件 | §4 全部 ✅；或任一 ⛔ → 在 chat 报告并暂停后续 sub-WP |
| Owner 决策 | 启动前 owner 显式 ack；本文档不预授权 |

### 8.2 PLAN-02-B — Docker GPU smoke

| 字段 / Field | 取值 / Value |
| --- | --- |
| 目标 | `docker run --gpus all` 拉一个最小 nvidia/cuda image，跑 `nvidia-smi`，确认 GPU 在容器内可见；不跑任何 ML workload |
| 输出 | `docker run` 日志（脱敏）+ `nvidia-smi` 输出截图 |
| 时间预算 | ≤ 1 小时 OPC 时间 |
| 前置依赖 | PLAN-02-A 完成 |
| 退出条件 | 4 张 GPU 全部在容器内可见；CUDA 编译可用 |
| Owner 决策 | 启动前 owner 显式 ack |

### 8.3 PLAN-02-C — 小模型 TTS / ASR smoke

| 字段 / Field | 取值 / Value |
| --- | --- |
| 目标 | 在 OPC 容器内跑一个**最小**中文 TTS 或 ASR 模型（如 CosyVoice base / SenseVoice small），用合成 fixture（`tools/tts-shootout/fixtures/`）作为输入，测 latency / throughput |
| 输出 | 一份 markdown 数据表（脱敏）；mp3 输出**留在 OPC**，不出园 |
| 时间预算 | ≤ 4 小时 OPC 时间 |
| 前置依赖 | PLAN-02-B 完成；vendor open-source license 已确认 |
| 退出条件 | 至少 1 个模型完整跑通 + 数据可读 |
| Owner 决策 | 启动前 owner 显式 ack；选 vendor 时 owner 与 Opus 协商 |

### 8.4 PLAN-02-D — Fish private deploy PoC

| 字段 / Field | 取值 / Value |
| --- | --- |
| 目标 | 把 Fish Speech 私有部署版本跑起来，用 `tools/tts-shootout/fixtures/` 的中文情感 fixture 测试；与 commercial API（如已有 WP-A2 数据）对比 |
| 输出 | 一份 PoC 报告（脱敏）：模型版本 / 部署方式 / latency 分布 / 主观情感评分（owner 自评，不录真实第三方音频） |
| 时间预算 | ≤ 8 小时 OPC 时间 |
| 前置依赖 | PLAN-02-C 完成；Fish Speech 私有部署 license 已确认；vendor 文档已读 |
| 退出条件 | Fish private 跑通 + 至少 5 个 fixture 跑出数据 |
| Owner 决策 | 启动前 owner 显式 ack；本 PoC 仅是数据收集，**不**预授权接入 HIMO runtime |

### 8.5 PLAN-02-E — 是否接 HIMO runtime 的 gateway design

| 字段 / Field | 取值 / Value |
| --- | --- |
| 目标 | **仅文档**：写一份"OPC private inference 若要接入 HIMO，gateway 在何处、契约怎么设、安全边界怎么定"的设计 memo（候选 Doc 48 或独立 memo） |
| 输出 | 一份 markdown 设计 memo（owner / Opus 共同 review） |
| 时间预算 | ≤ 4 小时（本地，不需要 OPC 实机） |
| 前置依赖 | PLAN-02-A..D 至少完成一项有意义的 PoC，提供数据支撑 |
| 退出条件 | memo 通过 owner review；若 owner 决定接入，再发独立 DEC（DEC-076+） |
| Owner 决策 | 启动前 owner 显式 ack；memo **不**是 DEC，**不**预授权接入 |

### 8.6 推进总顺序

```
PLAN-02-A 只读环境 → PLAN-02-B Docker GPU smoke
    │
    ▼
PLAN-02-C 小模型 smoke ──┐
                          │
PLAN-02-D Fish PoC ──────┴── PLAN-02-E gateway design memo
                              (依赖前置 PoC 数据)
                              │
                              ▼
                       owner 决定是否走 DEC 接入主线
```

**任意中断点都允许 owner 停止**，不要求一路走完。

---

## 9. Document Footer

- **Author**: Cursor / Opus（HIMO Core Runtime 主工程执行者），受 Owner Work Package ROUTE-A-TECHDEBT-01 Task 5 起草授权
- **Created**: 2026-05-25 (UTC+8)
- **Baseline commit at creation**: `938153d`
- **Authorized by**: Owner Work Package ROUTE-A-TECHDEBT-01 Task 5
- **Related documents**:
  - Doc 28 — Phase 2 P0 Runtime Gaps（GAP-07 lineage）
  - Doc 39 — HIMO Data Governance and Collection Readiness（治理红线 source of truth）
  - Doc 43 — Roadshow Multimodal Signal Contract（RoadshowSignal v1）
  - Doc 44 — Roadshow Demo Runbook + Apple Bridge Preflight
  - Doc 45 — HIMO Core Runtime Comprehensive Engineering Audit（§17 OPC 4x4090 readiness 引用）
  - Doc 46 — Roadshow Rehearsal Script and Fallback Playbook
  - DECISION_LOG.md DEC-062 / DEC-063（RoadshowSignal + ingest 治理）
  - `.cursor/rules/joi-after-action-gate.mdc`（gate 流程）
  - `.cursor/rules/docs-freeze-protection.mdc`（canonical Docs 冻结）
- **Next review trigger**:
  - WP-A2 / WP-A3 完成后 §5 决策树需 owner 复审
  - PLAN-02-A..E 任一完成后 §8 sub-WP 表需更新
  - 三个月免费窗口到期前 30 天 owner 与园区运营方对齐续用条件
  - 园区运营方变更网络 / 容器 / 数据出园规则
- **Lifecycle**: living readiness assessment；允许 in-place 更新；每次更新必须 (a) 走 `joi-after-action-gate.sh verify`，(b) 在文件顶部 Status 表中记录 baseline commit 跃迁，(c) **不**升级为 DEC，(d) `Docs/DOC_MANIFEST.json` 内 Doc 47 entry status 保持 `Operational · Infrastructure Readiness Assessment · Non-frozen`。
