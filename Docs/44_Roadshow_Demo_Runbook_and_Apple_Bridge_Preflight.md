# Doc 44 — Roadshow Demo Runbook and Apple Bridge Preflight Checklist
# Doc 44 — 路演演示手册与 Apple Bridge 启动前检查清单

> 本文档为 **operational runbook** + **preflight checklist**，专为「明天启动 MacBook Pro M4 Max 双端开发」前 30 分钟快速进入状态而写。
>
> This document is an **operational runbook** and **preflight checklist**, written so that the moment MacBook Pro M4 Max dual-device development starts tomorrow, the operator can be productive within 30 minutes.

---

## Document Status

| 字段 / Field             | 取值 / Value                                                                                              |
|--------------------------|----------------------------------------------------------------------------------------------------------|
| 类型 / Type              | Operational · Runbook · Pre-implementation · Non-frozen                                                  |
| 决策性质 / Decision Class | **NOT** an implementation approval. **NOT** a DEC. **NOT** part of `DECISION_LOG.md`.                    |
| 治理位置 / Governance    | `Docs/44_*.md`，不进入 `Docs/DOC_MANIFEST.json` 锁定列表；任何对 runtime / 协议 / 数据访问的实质性变动仍必须走 DEC。 |
| 授权范围 / Scope          | 仅为 owner 个人 / Joi 团队的 demo & dev 流程笔记；**不**授权任何实际 Apple capture、camera / mic 访问、real-user 数据、training data 入库或公网开放。 |
| 适用基线 / Applicable Base | HEAD = `7e2e3fd` (style(ui): align debug console scrollbar with dark theme)，所有 DEC-062 / DEC-063 / DEC-064 / DEC-065 / DEC-066 invariants in force。 |
| 失效条件 / Expiry         | (a) DEC-063 endpoint / Origin policy 变更；(b) `RoadshowSignal` schema 变更；(c) `JOI_ROADSHOW_INGEST_ENABLED` semantics 变更；任一发生时本文件需 owner 重新 review。 |

**明示否定（read carefully before doing anything）：**

- 本文档**不**授权任何对真实摄像头 / 真实麦克风 / 深度传感器 / 心率 / 皮电的访问。
- 本文档**不**授权任何 real-user data 采集。
- 本文档**不**授权 training data 入库。
- 本文档**不**授权 production 部署。
- 本文档**不**取代 Doc 39 §15 14 项 readiness gate；本文档仅是「明天调通 MacBook ↔ VPS 走通低维信号回路」的操作清单。
- 本文档**不**修改 `src/**` / `public/**` / `tests/**` / `scripts/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` 任何一行；它是纯 markdown runbook。

This document does NOT authorise any access to real camera / microphone / depth sensor / heart rate / GSR data. It does NOT authorise real-user data collection or training-data ingestion. It does NOT approve production deployment. It does NOT replace Doc 39 §15's fourteen readiness gates. It modifies no `src/**` / `public/**` / `tests/**` / `scripts/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` line.

---

## 1. Current System State · 当前系统状态

截至 baseline `7e2e3fd`：

- ✅ **HIMO Core Runtime** 已具备 Roadshow Debug Console (`public/debug.html` + `src/roadshow/**`)。
- ✅ **`RoadshowSignal` v1 contract** 已在 DEC-062 / Doc 43 v0.2 锁定（9 个分类字段 + `confidence` + `timestampMs` + 可选 `sessionId` / `turnId`）。
- ✅ **`demo_simulator`** 已实现于 `public/roadshow-simulator.js`，提供 5 个 scenario preset：`approach_screen` / `long_silence` / `fast_speech` / `fragile_memory` / `leaving_frame`。
- ✅ **HTTP ingest bridge** 已在 DEC-063 实现：3 个 endpoint（POST `/api/dev/roadshow/signal` / GET `/api/dev/roadshow/latest` / GET `/api/dev/roadshow/history`），8 KiB body cap，localhost-only Origin，默认 `JOI_ROADSHOW_INGEST_ENABLED=false`。
- ✅ **Debug Console 可视化层**：DEC-064 mission-control shell + DEC-065 Roadshow Visual Board + DEC-066 Runtime Flow / Face Card / Raw Debug JSON 全部 land，可视化 ↔ snapshot 已接通。
- ⛔ **MacBook Pro `apple_bridge`** 尚未实现。`public/debug.html` 内 `apple_bridge` 模式只会 GET `/latest` / `/history`，**不会** POST；emitter 端要由明天的 MacBook 工作流补齐。
- ⛔ **Apple capture（camera / mic / depth / face landmarks）** 尚未实现。Doc 39 §15 14 项 readiness gate 中没有任何一项被消费。
- ⛔ **`JOI_ROADSHOW_INGEST_TRUST_REMOTE`** 在 DEC-063 v1 里**未实现**；任何远程 / 非 localhost Origin 一律 403。

At baseline `7e2e3fd`, the runtime ships the Roadshow Debug Console, the locked v1 `RoadshowSignal` schema, the demo simulator, and the HTTP ingest bridge with five visualization slices wired. The MacBook `apple_bridge` emitter, any real Apple capture path, and remote-Origin acceptance are all unimplemented.

---

## 2. Hardware Topology · 硬件拓扑

```
┌─────────────────────────┐      ┌──────────────────────────┐      ┌────────────────────────────────┐
│ Win11 PC                │      │ VPS                      │      │ MacBook Pro M4 Max             │
│ owner control surface   │ ───▶ │ HIMO Core Runtime        │ ◀─── │ apple_bridge emitter (planned) │
│ - Chromium debug panel  │      │ Roadshow Debug Console   │      │ - Swift / Node / Python emitter │
│ - Cursor IDE            │      │ ws://… + /api/dev/…      │      │ - SSH tunnel to VPS            │
└─────────────────────────┘      └──────────────────────────┘      └────────────────────────────────┘
       owner only                  authoritative runtime              demo-time capture surface
```

| 端 / Node         | 角色 / Role                                                         | 当前状态 / Status      |
|-------------------|--------------------------------------------------------------------|------------------------|
| Win11 PC          | owner 操作 / Debug Console 浏览端 / Cursor IDE。                      | 已就绪 / Ready         |
| VPS               | HIMO Core Runtime / Roadshow Debug Console 实际运行端；唯一可信 runtime。 | 已就绪 / Ready         |
| MacBook Pro M4 Max | 明天的 Apple signal capture + `apple_bridge` emitter 端；不跑 runtime。 | 未上线 / Not yet wired |

**职责边界 / Responsibility boundaries：**

- VPS 是**唯一**持有真实 runtime / strategy / memory / safety 的节点。MacBook **永远只**是 emitter，**不**回写 memory、**不**触发 strategy、**不**判定 safety。
- Win11 PC 永远是 owner-only 控制面（浏览器、Cursor IDE）；**不**承担 capture，**不**跑 runtime，**不**做转发。
- 任何「让 Mac 直接接 owner-facing UI」「让 Win11 接摄像头」「让 VPS 接真实硬件」的变动都**不**在本 runbook 范围；需要新 DEC。

The VPS is the **sole** authoritative runtime; the MacBook is **only** an emitter; the Win11 PC is **only** owner control surface. Any deviation requires a fresh DEC.

---

## 3. Network Topology · 网络拓扑

### 3.1 当前生效的访问规则（DEC-063 锁定）

- POST `/api/dev/roadshow/signal` 的 Origin 白名单：`localhost` / `127.0.0.1` / `::1`（精确匹配主机名；端口任意）。
- GET `/api/dev/roadshow/latest` / `/history` 同样默认拒绝远程 Origin。
- `JOI_ROADSHOW_INGEST_TRUST_REMOTE` 在 v1 **未实现**，任何启用尝试都将被视为不存在。
- 8 KiB POST body cap（`MAX_BODY_BYTES = 8 * 1024`）；超过即 413。
- `content-type` 必须以 `application/json` 开头；其它即 415。
- 错误信封统一 `{ ok: false, reason: "..." }` JSON。

### 3.2 明天 MacBook 的两种推荐通道（任选其一）

**A. SSH tunnel（推荐 default）：**

```bash
# 在 MacBook 上跑（一次性 / 后台）；
# 把 VPS 上的 :PORT 转发为 MacBook 上的 localhost:PORT。
ssh -N -L <PORT>:127.0.0.1:<PORT> joi-vps

# 此后 MacBook 上的 emitter 直接 POST 到 localhost。
# VPS 端看到的 Origin 是 localhost，符合 DEC-063 白名单。
curl -X POST http://127.0.0.1:<PORT>/api/dev/roadshow/signal \
     -H "content-type: application/json" \
     -H "origin: http://localhost:<PORT>" \
     --data @signal.json
```

`<PORT>` 与 owner 当前 VPS 的 Joi WebSocket / HTTP 端口一致（baseline `7e2e3fd` 下与 Debug Console 同 port）。

**B. 直连 VPS 公网 IP（不推荐 / DEC-063 v1 下不会被放行）：**

```bash
# 这会得到 403：origin not allowed (DEC-063 v1 default-deny)
curl -X POST http://<vps-ip>:<PORT>/api/dev/roadshow/signal \
     -H "content-type: application/json" \
     -H "origin: http://<vps-ip>:<PORT>" \
     --data @signal.json
```

如确需远程 Origin，**先**写新 DEC（候选编号建议 DEC-068+），明确：威胁模型 / 鉴权方式 / `JOI_ROADSHOW_INGEST_TRUST_REMOTE` 语义 / 速率限制 / IP allowlist。本 runbook **不**预授权任何此类放开。

**结论：明天默认走 SSH tunnel；MacBook → `localhost:<PORT>` → SSH → VPS。**

The default tomorrow is an SSH tunnel; the MacBook emitter posts to `localhost`, the tunnel forwards into the VPS, and the VPS Origin allowlist is satisfied. Direct public-IP POSTs from a non-local Origin will return 403 under DEC-063 v1; loosening that requires a fresh DEC.

---

## 4. Required Flags · 必备环境变量与开关

### 4.1 VPS server-side（启动 runtime 前）

| 变量名 / Var                       | 取值 / Value | 含义 / Meaning                                                                   |
|------------------------------------|--------------|----------------------------------------------------------------------------------|
| `JOI_ROADSHOW_INGEST_ENABLED`      | `true`       | 打开 `/api/dev/roadshow/signal` POST 端口（默认 `false` → 403）。owner-controlled，per-session。 |
| `JOI_ROADSHOW_INGEST_TRUST_REMOTE` | **不要设**   | DEC-063 v1 未实现；设了也无效；后续启用必须发新 DEC。                                |

**启动示例 / Launch example：**

```bash
# 在 VPS 上：
JOI_ROADSHOW_INGEST_ENABLED=true npm start
# 或写入 owner 的 .env（仅 owner 私有 .env，不要 commit）
```

**关闭示例 / Disable example：**

```bash
# 演出结束后立即关闭：
unset JOI_ROADSHOW_INGEST_ENABLED
# 或重启 runtime 不带这个 env。
# 关闭后所有 POST /signal 立刻 403 (reason: "JOI_ROADSHOW_INGEST_ENABLED is false")。
```

### 4.2 Browser client-side（owner 浏览器）

| 来源 / Source                    | Key                            | Value    | 含义 / Meaning                                                       |
|----------------------------------|--------------------------------|----------|----------------------------------------------------------------------|
| `localStorage` (DEC-062 锁定)    | `JOI_ROADSHOW_PANEL_ENABLED`   | `"true"` | 打开 Debug Console 的 Roadshow Visual Board / Source UX。默认关闭。       |

**打开方式 / Enable in browser console（在 Debug Console 页面 F12 → Console）：**

```js
localStorage.setItem("JOI_ROADSHOW_PANEL_ENABLED", "true");
location.reload();
```

**关闭方式 / Disable：**

```js
localStorage.removeItem("JOI_ROADSHOW_PANEL_ENABLED");
location.reload();
```

### 4.3 Debug Console 内 source 选择

打开 Debug Console → 上方 Roadshow 区域 → `Source` 下拉框 → 选 **`apple_bridge`**。

- `demo_simulator`（默认）：浏览器本地 simulator 驱动 9 维 stat-grid。
- `apple_bridge`：每 500 ms GET `/api/dev/roadshow/latest` + `/history`；面板展示 ingest 进来的 signal。

切到 `apple_bridge` 后，scenario 按钮会被禁用（DEC-063 `setScenarioControlsDisabled` 行为）；信号来源完全由 `/signal` POST 决定。

---

## 5. Apple Bridge Preflight Checklist · 启动前检查清单

按顺序逐项 ✅，**任何一项 ⛔ 都不要继续往下走**。

### 5.1 网络可达性 / Network reachability

- [ ] MacBook 能 `ping` 到 VPS 公网 IP（或 hostname）。
- [ ] MacBook 能 `ssh joi-vps` 成功登录（`~/.ssh/config` 已写好 alias、不需要密码）。
- [ ] SSH tunnel 已建立：`ssh -N -L <PORT>:127.0.0.1:<PORT> joi-vps`（后台或独立终端）。
- [ ] 在 MacBook 上 `curl http://127.0.0.1:<PORT>/` 能返回 Debug Console HTML 或 ws upgrade hint（说明 tunnel 通了）。

### 5.2 Runtime 状态 / Runtime state

- [ ] VPS 上 HIMO Core Runtime 已启动，且 env 中 `JOI_ROADSHOW_INGEST_ENABLED=true`。
- [ ] 在 owner Win11 浏览器中打开 Debug Console，能看到 `HIMO Core Runtime / JOI Roadshow Debug Console`。
- [ ] `localStorage.JOI_ROADSHOW_PANEL_ENABLED === "true"`，Roadshow Visual Board 可见。
- [ ] 当前 Source 下拉为 `demo_simulator`，9 张 signal-card 显示 baseline / 第一组 scenario 数据。

### 5.3 工具准备 / Tooling on MacBook

- [ ] `curl` 可用（系统自带）。
- [ ] **Optional**：Node ≥ 20 / Python ≥ 3.11 / Swift 5.x — 任选其一作为 emitter 实现语言（明天 C5-B 决定）。
- [ ] 时钟同步：`date -u` 与 VPS 上 `date -u` 误差 < 2 秒（防止 `timestampMs` 错乱）。

### 5.4 烟雾测试 / Smoke tests

按顺序跑 §7「Manual Test Commands」里的 4 条 curl；要求：

- [ ] `POST /signal` 返回 `{"ok":true,...}` 且 HTTP 200。
- [ ] `GET /latest` 返回刚才 POST 的 signal（字段全 match）。
- [ ] `GET /history` 长度 ≥ 1。
- [ ] 浏览器 Debug Console（owner 端）source 切到 `apple_bridge`，500 ms 内 9 张 signal-card 更新为 curl 发出的值。

### 5.5 治理 / Data-governance gate

- [ ] **明确确认**：本次 demo **不**会涉及任何真实 user。emitter 端不接 camera / mic / depth / heart rate / GSR。
- [ ] **明确确认**：emitter 发出的 JSON 中**没有**任一 `FORBIDDEN_RAW_KEYS`（28 项详见 §11 Appendix A）。
- [ ] **明确确认**：MacBook 上不存有任何 raw audio / video / image / face embedding。
- [ ] **明确确认**：当前 owner 自己一人在场；任何 third-party 在场都先 abort。

### 5.6 收尾约定 / Shutdown handshake

- [ ] 演出 / 调试结束后立即 `unset JOI_ROADSHOW_INGEST_ENABLED` 并重启 runtime。
- [ ] 同时关闭 SSH tunnel（`fg` → Ctrl-C 或杀 ssh 进程）。
- [ ] 浏览器侧若不再需要 Roadshow，`localStorage.removeItem("JOI_ROADSHOW_PANEL_ENABLED")`。
- [ ] **本会话结束前 commit 任何变动**（emitter 脚本要 land 必须独立 DEC + gate script）。

The preflight is strictly sequential; any ⛔ checkbox aborts the launch. The data-governance gate (§5.5) is non-negotiable.

---

## 6. Roadshow Demo Scenarios · 演出场景

> 以下 5 个 scenario 与 `public/roadshow-simulator.js` 的 `SCENARIO_PRESETS` byte-equivalent（DEC-062 锁定）；MacBook emitter 应严格按这些字段值发 `RoadshowSignal`，便于 owner 在 Debug Console 上对照视觉效果。
>
> The 5 scenarios below are byte-equivalent to `SCENARIO_PRESETS` in `public/roadshow-simulator.js` (locked by DEC-062). The MacBook emitter should emit `RoadshowSignal` payloads with exactly these field values so the owner can match the visual Debug Console output against the simulator baseline.

每个 scenario 都按统一格式描述：**操作 / signal / 期望 Debug Console / 期望 JOI 表达 / 失败兜底**。

### 6.1 `approach_screen` — 靠近屏幕、寻求接近

| 项 / Field                | 内容 / Content                                                                                                                              |
|---------------------------|---------------------------------------------------------------------------------------------------------------------------------------------|
| 操作动作 / Action          | 用户从远处走到屏幕前 ≤ 60 cm，注视屏幕。                                                                                                          |
| `RoadshowSignal` 字段     | `proximity=near` · `gaze=toward_screen` · `posture=leaning_in` · `speechPace=normal` · `voiceEnergy=normal` · `silence=none` · `interactionState=seeking_closeness` · `confidence=1.0` |
| Debug Console 应显示       | Roadshow Visual Board：proximity 卡 "near" / gaze "toward_screen" / posture "leaning_in" / interactionState chip "seeking_closeness"；Active Scenario Chip 高亮；Confidence bar 100%；Sparkline 出现新点。 |
| JOI 应表现                 | Avatar Face Card：gaze 居中、expression "warm"、gesture "lean_in"（demo simulator 既有派生；apple_bridge 不直接改 avatar，需 runtime 端策略加工）。 |
| 失败兜底 / Fallback        | 若 5 秒内 panel 无更新 → 切回 `demo_simulator` 复现一遍以排除 emitter；若 simulator 也无反应 → 见 §8 Failure Triage。                                |

### 6.2 `long_silence` — 长沉默、低能量

| 项 / Field            | 内容 / Content                                                                                                                            |
|-----------------------|-------------------------------------------------------------------------------------------------------------------------------------------|
| 操作动作 / Action      | 用户坐在屏幕前但 ≥ 10 秒不说话，能量低。                                                                                                       |
| `RoadshowSignal` 字段 | `proximity=normal` · `gaze=toward_screen` · `posture=neutral` · `speechPace=normal` · `voiceEnergy=low` · `silence=long` · `interactionState=calm` · `confidence=0.85` |
| Debug Console 应显示  | silence 卡 "long" 高亮（warning band）；voiceEnergy "low"；interactionState "calm"；Sparkline confidence 略低于 1。                              |
| JOI 应表现             | Avatar 保持安静、不抢话；expression "calm"，gaze 维持 toward_screen。Runtime 不应主动开口（runtime 端策略决定）。                                  |
| 失败兜底 / Fallback    | 若 JOI 在 long silence 期间主动开口 → 这是 runtime / strategy 议题，**不**属于 emitter；不要急着改 emitter。                                       |

### 6.3 `fast_speech` — 快速、高能、焦虑

| 项 / Field            | 内容 / Content                                                                                                                          |
|-----------------------|-----------------------------------------------------------------------------------------------------------------------------------------|
| 操作动作 / Action      | 用户语速明显加快、声压大、情绪上扬。                                                                                                          |
| `RoadshowSignal` 字段 | `proximity=normal` · `gaze=toward_screen` · `posture=neutral` · `speechPace=fast` · `voiceEnergy=high` · `silence=none` · `interactionState=anxious` · `confidence=0.9` |
| Debug Console 应显示  | speechPace 卡 "fast" / voiceEnergy "high" / interactionState chip "anxious"（risk-tinted）；Sparkline confidence ≈ 0.9。                    |
| JOI 应表现             | runtime 端策略可降语速、降语气；emitter 端只负责报状态，**不**承担降级判断。                                                                       |
| 失败兜底 / Fallback    | 若 interactionState 一直停留 "anxious" 但 JOI 不响应 → safety / strategy 议题，独立排查。                                                       |

### 6.4 `fragile_memory` — 脆弱、回避注视、慢速

| 项 / Field            | 内容 / Content                                                                                                                       |
|-----------------------|--------------------------------------------------------------------------------------------------------------------------------------|
| 操作动作 / Action      | 用户低头、向后靠、语速慢、能量低、短暂沉默。                                                                                                  |
| `RoadshowSignal` 字段 | `proximity=normal` · `gaze=away` · `posture=leaning_back` · `speechPace=slow` · `voiceEnergy=low` · `silence=short` · `interactionState=fragile` · `confidence=0.7` |
| Debug Console 应显示  | gaze "away" / posture "leaning_back" / interactionState chip "fragile"（risk-tinted）；Confidence bar 70%。                              |
| JOI 应表现             | Face Card：eyes 微偏（FACE_GAZE_OFFSETS.away）、mouth 路径偏 "fragile"；runtime 端策略可触发 memory-surfacing 软抚慰。                          |
| 失败兜底 / Fallback    | 若 confidence < 0.7 但视觉无 "fragile" 标记 → 检查 ingester 是否拿到最新 signal（`/latest` 直查）。                                              |

### 6.5 `leaving_frame` — 离开镜头、不确定

| 项 / Field            | 内容 / Content                                                                                                                       |
|-----------------------|--------------------------------------------------------------------------------------------------------------------------------------|
| 操作动作 / Action      | 用户起身离开屏幕；多数感官字段进入 `unknown`。                                                                                              |
| `RoadshowSignal` 字段 | `proximity=absent` · `gaze=unknown` · `posture=unknown` · `speechPace=unknown` · `voiceEnergy=unknown` · `silence=long` · `interactionState=calm` · `confidence=0.6` |
| Debug Console 应显示  | proximity 卡 "absent" 高亮；多数卡变 "unknown"；Sparkline confidence 跌到 0.6。                                                            |
| JOI 应表现             | runtime 端策略：进入 idle / quiet mode；avatar 减少表达。emitter 端只负责报 absent + unknown。                                                |
| 失败兜底 / Fallback    | 若 Debug Console 仍显示前一帧 → 检查 emitter 是否真的发了新 signal；`/latest` 查 `timestampMs` 是否在更新。                                       |

**演出顺序建议（owner-pacing，不强制）：**

`approach_screen` → `long_silence` → `fast_speech` → `fragile_memory` → `leaving_frame`

→ 自然形成「靠近 → 沉默 → 焦虑高峰 → 脆弱低谷 → 离场」的情绪弧。

**任何 scenario 失败都不要继续往下；先回到 `demo_simulator` 复现，再去 §8 排查。**

Any failed scenario halts the rehearsal; recover by switching back to `demo_simulator` to isolate whether the issue is in the emitter or the runtime, then consult §8.

---

## 7. Manual Test Commands · 手动测试命令

> 所有命令假设：(a) SSH tunnel 已建立，本地 `localhost:<PORT>` 通到 VPS；(b) `JOI_ROADSHOW_INGEST_ENABLED=true`。
>
> 替换 `<PORT>` 为 owner 当前 Joi runtime 监听的端口。

### 7.1 POST `apple_bridge` signal — 发送一条 `approach_screen` 信号

```bash
curl -i -X POST "http://127.0.0.1:<PORT>/api/dev/roadshow/signal" \
  -H "content-type: application/json" \
  -H "origin: http://localhost:<PORT>" \
  --data '{
    "source": "apple_bridge",
    "timestampMs": '"$(date +%s%3N)"',
    "proximity": "near",
    "gaze": "toward_screen",
    "posture": "leaning_in",
    "speechPace": "normal",
    "voiceEnergy": "normal",
    "silence": "none",
    "interactionState": "seeking_closeness",
    "confidence": 0.9
  }'
```

期望响应 / Expected response：

```
HTTP/1.1 200 OK
content-type: application/json; charset=utf-8

{"ok":true,"latest":{ ...同 payload，但 server 端归一化后的对象... }}
```

### 7.2 GET `/latest` — 取最近一条

```bash
curl -s "http://127.0.0.1:<PORT>/api/dev/roadshow/latest" | jq .
```

期望返回结构 / Expected：

```json
{
  "ok": true,
  "latest": {
    "source": "apple_bridge",
    "timestampMs": 1747734000000,
    "proximity": "near",
    "gaze": "toward_screen",
    "posture": "leaning_in",
    "speechPace": "normal",
    "voiceEnergy": "normal",
    "silence": "none",
    "interactionState": "seeking_closeness",
    "confidence": 0.9
  }
}
```

若 latest 为 null（还没有 POST 过）：

```json
{ "ok": true, "latest": null }
```

### 7.3 GET `/history` — 取最近 5 条 ring buffer

```bash
curl -s "http://127.0.0.1:<PORT>/api/dev/roadshow/history" | jq .
```

期望 / Expected（newest first，按 DEC-063 实现顺序）：

```json
{
  "ok": true,
  "history": [
    { "source": "apple_bridge", "timestampMs": 174..., "proximity": "...", ... },
    { "source": "apple_bridge", "timestampMs": 174..., "proximity": "...", ... }
  ]
}
```

### 7.4 故意触发各类错误（自检 / 教学用）

| 想触发 / Goal                  | 命令 / Command (简化)                                                                                              | 期望 / Expected                                                |
|--------------------------------|-------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------|
| 403 flag off                   | runtime 端 `unset JOI_ROADSHOW_INGEST_ENABLED` 后再 POST                                                          | `403 {"ok":false,"reason":"JOI_ROADSHOW_INGEST_ENABLED is false"}` |
| 403 non-local Origin           | `curl -H "origin: http://evil.example"` 直接发                                                                     | `403 {"ok":false,"reason":"origin not allowed (DEC-063 v1 default-deny)"}` |
| 415 wrong content-type         | `curl -H "content-type: text/plain" --data 'hi'`                                                                  | `415 {"ok":false,"reason":"unsupported content-type"}`         |
| 400 invalid schema             | POST `{"source":"apple_bridge"}`（缺字段）                                                                          | `400 {"ok":false,"reason":"..."}` 含 Zod 错误细节                |
| 400 forbidden raw key          | POST 时附 `"rawAudio":"…"`                                                                                          | `400 {"ok":false,"reason":"forbidden raw key: rawAudio"}` 或同等结构 |
| 413 body too large             | POST > 8 KiB JSON                                                                                                  | `413 {"ok":false,"reason":"body exceeds 8 KiB cap"}`           |
| 405 wrong method               | `curl -X PUT /api/dev/roadshow/signal`                                                                             | `405 {"ok":false,"reason":"method not allowed (expect POST)"}` |

These probes are also unit-tested in `tests/roadshow/roadshowHttpIngest.test.ts`; the runbook section just reminds the operator how to reproduce them by hand on a live VPS.

---

## 8. Failure Triage · 常见失败排查

> 排查顺序：**最外层网络 → endpoint flag → Origin → schema → 治理拦截 → panel UI**。任何一层都不要跳过。

| 症状 / Symptom                                                       | 最可能原因 / Most likely cause                                              | 处置 / Fix                                                                                                                          |
|----------------------------------------------------------------------|----------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------|
| POST → `403 JOI_ROADSHOW_INGEST_ENABLED is false`                    | VPS env 没设 `JOI_ROADSHOW_INGEST_ENABLED=true`                            | 在 VPS 上 `JOI_ROADSHOW_INGEST_ENABLED=true npm start` 重启 runtime。                                                                |
| POST → `403 origin not allowed (DEC-063 v1 default-deny)`            | Origin header 不是 `localhost`/`127.0.0.1`/`::1`                            | 走 SSH tunnel；emitter 显式带 `-H "origin: http://localhost:<PORT>"`。**不要**改 server 去信任远程；要改就发 DEC。                          |
| POST → `415 unsupported content-type`                                | 没带或写错 `content-type`                                                   | `-H "content-type: application/json"`。                                                                                              |
| POST → `400 invalid JSON: ...`                                       | body 不是合法 JSON                                                          | `echo "<body>" | jq .` 本地先 lint。                                                                                                  |
| POST → `400` 含 Zod 字段错误                                          | Schema 校验失败（缺字段 / 枚举值非法 / `confidence` 越界）                     | 对照 §11 Appendix A 9 个字段 + confidence + timestampMs；任何值要是封闭枚举的合法值。                                                       |
| POST → `400 forbidden raw key: <name>`                               | payload 里出现了 `FORBIDDEN_RAW_KEYS` 中的字段（28 项）                       | **绝对不要 workaround**。这是治理保护；emitter 端把该字段去掉。raw audio / video / face / gaze vector 永远不可发。                          |
| POST → `413 body exceeds 8 KiB cap`                                  | payload 太大（不应该发生：合法 signal 远小于 1 KiB）                          | 检查 emitter 是否误把整段日志 / 字符串数组 / 多帧合并塞进 body。                                                                          |
| POST → `405 method not allowed (expect POST)`                        | 误用 GET / PUT / DELETE                                                    | 改回 POST。                                                                                                                          |
| Debug Console 看不见 Roadshow Visual Board                            | `localStorage.JOI_ROADSHOW_PANEL_ENABLED` 不是 `"true"`                     | 浏览器 console: `localStorage.setItem("JOI_ROADSHOW_PANEL_ENABLED","true"); location.reload();`                                       |
| Source 切换到 `apple_bridge` 后 9 张 signal-card 不动                  | (a) source 没切对；(b) 没 POST 过；(c) ingester 没生效                          | (a) 重新选；(b) 重发一条 §7.1 curl；(c) `curl /latest` 直接看 ingester 是否拿到 — 若 `latest:null` 则 emitter 端有问题，否则 panel 端有问题。 |
| `/latest` 返回 `{"ok":true,"latest":null}`                            | 还没有 POST 过 / runtime 刚重启 → ingester ring buffer 空                     | 先发一条 §7.1；正常。                                                                                                                  |
| Debug Console 中 `apple_bridge` 模式 ingest health 一直 `idle`         | 500 ms 轮询请求失败 / 跨域 / 路径错                                          | 浏览器 F12 → Network 看 `/latest` 的 status & headers；按 §3.1 排查。                                                                  |
| MacBook 上 `ssh -L` 报 "Could not request local forwarding"           | 端口被占用 / 已有同名 tunnel                                                  | `lsof -iTCP:<PORT> -sTCP:LISTEN` 看占用；杀掉旧 ssh。                                                                                  |
| MacBook 时间与 VPS 偏差大 → Debug Console sparkline 时序错乱            | NTP 没同步                                                                  | `sntp -sS time.apple.com`；目标偏差 < 2 秒。                                                                                          |
| 浏览器 console 报 `__joiDebugConsole__` undefined                     | C4-D wiring 未加载（baseline 不对）                                          | `git log --oneline -1` 确认 HEAD ≥ `48f527d`；`git status` 应无 modified。                                                            |
| 想直接在 Debug Console 看 raw debug_snapshot                          | 不知道在哪                                                                  | 滚到页面底部 `Raw Debug JSON · 原始 debug_snapshot` → 展开 `<details>`。                                                                |
| 切回 `demo_simulator` 后 scenario 按钮仍 disabled                      | source 切换没触发 `setScenarioControlsDisabled`                              | 刷新页面；或检查 `#roadshowSourceSelect.value` 是否真是 `"demo_simulator"`。                                                              |

**通用绿色按钮：**

任何拿不准的状况都可以走「**回到 demo_simulator** → **复现** → **如果 simulator 也异常则不是 emitter 问题**」这条二分路径。

The default green-button move when any roadshow behaviour is unclear: switch back to `demo_simulator`, reproduce; if the simulator misbehaves too, the bug is not in the emitter.

---

## 9. Tomorrow's Work Packages · 明天的工作包候选

> 以下都是 **候选**，**全部需要 owner 独立授权 + 独立 DEC**。本 runbook **不**预授权任何一项。

| WP 代号 / Code | 标题 / Title                                              | 主体内容 / Substance                                                                                                                                                | DEC 候选 / DEC slot |
|----------------|-----------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------|
| **C5-B**       | Apple Bridge Minimal Emitter                              | 在 MacBook 上写一个最小 emitter（Node / Python / Swift 任选其一），手动按钮触发 5 个 scenario，**只发** §6 / §11 表里的字段。**不**接 camera / mic / depth。                          | DEC-067 (proposed)  |
| **C5-C**       | MacBook Low-Dimensional Signal Extraction (Phase 0)        | 在 MacBook 上从 camera / mic 派生低维 signal（仅 `proximity` / `silence` / `voiceEnergy` 等枚举值），**严格不**留 raw frame / raw audio。需配套 owner-only consent flow & 删除策略。 | DEC-068 (proposed)  |
| **C5-D**       | Roadshow Rehearsal Script (Wizard-of-Oz)                   | 把 §6 五个 scenario 编排成一份 timed rehearsal 文档（什么时刻、哪个 scenario、owner 自己当用户、读哪些口播），供 demo 排练。纯文档。                                                | (no DEC, doc only)  |
| **C5-E**       | Fallback Mode and Recording Plan                          | 网络不通 / Apple capture 失败时的 fallback：自动回到 `demo_simulator` + 演出录屏 + 取消条件 + abort 信号。需要 runtime / UI 两面权衡，可能拆多片。                                | DEC-069 (proposed)  |
| **C5-F**（占位）| Apple Capture Data Governance Memo                        | 真正接 camera / mic 之前的治理 memo（同意书、删除窗口、是否对外分享、IP allowlist、`JOI_ROADSHOW_INGEST_TRUST_REMOTE` 启用条件）。**必须先于** C5-C 实施。                              | Doc 45 (proposed)   |

依赖关系：**C5-F memo → C5-B emitter → 烟雾测试 → C5-D rehearsal → C5-E fallback → C5-C real Apple capture**。

不要颠倒。任何一步 owner 没批就停。

The work packages are sequential; do not invert the order. C5-F (governance memo) must precede any real Apple capture (C5-C).

---

## 10. Non-claims · 明示否定（再读一次）

本 runbook：

- ❌ **不**实现任何真实 Apple capture；不接 camera / mic / depth / ARKit / Vision framework / face landmarks / gaze tracking / 心率 / GSR。
- ❌ **不**实现 `apple_bridge` emitter；emitter 待明天 C5-B 独立 DEC 之后才能写。
- ❌ **不**修改任何 `src/**` / `public/**` / `tests/**` / `scripts/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` 字节。
- ❌ **不**新增 endpoint / WebSocket message / ServerMessage / debug_snapshot 字段。
- ❌ **不**放宽 Origin policy；本文档明确指出「直连公网 IP 是反模式」。
- ❌ **不**启用 `JOI_ROADSHOW_INGEST_TRUST_REMOTE`；该 flag 在 DEC-063 v1 不存在。
- ❌ **不**采集任何 real-user data；不留 raw audio / video / image / embedding / 任一 `FORBIDDEN_RAW_KEYS`。
- ❌ **不**贡献任何 training data。
- ❌ **不**主张 production readiness。
- ❌ **不**主张 legal / privacy / GDPR / PIPL 合规。任何真实采集前 owner 必须独立完成 Doc 45 (proposed C5-F) 治理 memo。
- ❌ **不**取代 Doc 39 §15 的 14 项 readiness gate。
- ❌ **不**预授权任何运行时行为变化；任何 runtime / 协议 / safety / strategy 层改动都需要新 DEC。
- ❌ **不**承诺明天一定会执行 C5-B / C5-C / C5-D / C5-E / C5-F；owner 可以随时改顺序、跳过、推迟。

This runbook authorises no real Apple capture, no `apple_bridge` emitter, no `src/**` / `public/**` / `tests/**` / `scripts/**` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` edit, no new endpoint or protocol field, no relaxation of the Origin policy, no `JOI_ROADSHOW_INGEST_TRUST_REMOTE`, no real-user data collection, no training-data contribution, no production-readiness claim, no legal / privacy / GDPR / PIPL compliance claim, no replacement of Doc 39 §15 readiness gates, no runtime / protocol / safety / strategy change, and no commitment to executing C5-B..C5-F tomorrow.

---

## 11. Appendix A — `RoadshowSignal` v1 字段速查 / Quick Reference

> Mirrored from `src/roadshow/roadshowSignalTypes.ts` (DEC-062 锁定)。**不**改 schema，仅快速查阅。

**9 个分类字段 + `confidence` + `timestampMs` + optional `sessionId` / `turnId`：**

| 字段 / Field        | 允许值 / Allowed values                                                                                                  |
|---------------------|--------------------------------------------------------------------------------------------------------------------------|
| `source`            | `demo_simulator` · `apple_bridge`                                                                                        |
| `proximity`         | `absent` · `far` · `normal` · `near` · `unknown`                                                                          |
| `gaze`              | `toward_screen` · `away` · `unknown`                                                                                      |
| `posture`           | `leaning_in` · `neutral` · `leaning_back` · `unknown`                                                                     |
| `speechPace`        | `slow` · `normal` · `fast` · `unknown`                                                                                    |
| `voiceEnergy`       | `low` · `normal` · `high` · `unknown`                                                                                     |
| `silence`           | `none` · `short` · `long`                                                                                                 |
| `interactionState`  | `calm` · `seeking_closeness` · `anxious` · `fragile` · `unknown`                                                          |
| `confidence`        | finite number in `[0, 1]`；`NaN` / `Infinity` / 负数 / `>1` 拒收。                                                          |
| `timestampMs`       | finite non-negative number；不要求跨 emitter 单调。                                                                          |
| `sessionId` (opt)   | non-empty opaque string；不要传 PII；空串拒收。                                                                              |
| `turnId` (opt)      | non-empty opaque string；空串拒收。                                                                                          |

> 实际允许枚举值以 `roadshowSignalTypes.ts` 当前 commit 为准；本表为方便速查，**不**是 source of truth。

**`FORBIDDEN_RAW_KEYS`（28 项；任一出现即 400）：**

```
DEC-059 原集（15）：
  currentUserText, rawUserText, userText, rawText, transcript, rawTranscript,
  userMessage, messageText, rawAudio, audioBuffer, rawVideo, videoFrame,
  imageFrame, faceEmbedding, gazeVector

Roadshow 扩展（13）：
  roadshowImageBuffer, roadshowAudioBuffer, roadshowVideoBuffer, depthMap,
  facialKeypoints, boundingBoxes, poseKeypoints, cameraFrame, microphoneSample,
  lidarPoints, eyeTrackingVector, heartRate, respirationRate, galvanicSkinResponse
```

The complete and authoritative list is `FORBIDDEN_RAW_KEYS` in `src/roadshow/roadshowSignalTypes.ts`. Any key in this set, regardless of value, causes the validator to 400 the request before schema validation.

---

## 12. Appendix B — 关联文件 / Mirror References

| 引用 / Reference                                                                                                                       | 描述 / Note                                                                |
|---------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------|
| `Docs/43_Roadshow_Multimodal_Signal_Contract_and_Debug_Simulator_Design_Memo.md` (v0.2)                                                | `RoadshowSignal` 设计 memo；本 runbook 引用值的最终 source of truth。           |
| `src/roadshow/roadshowSignalTypes.ts`                                                                                                  | schema / 枚举 / `FORBIDDEN_RAW_KEYS` 实现。                                  |
| `src/roadshow/roadshowSignalValidator.ts`                                                                                              | validator 实现；与 `public/roadshow-simulator.js` 内 mirror validator 等价。   |
| `src/roadshow/roadshowHttpHandlers.ts`                                                                                                 | DEC-063 HTTP ingest bridge 实现；endpoint / Origin / 8 KiB cap / 错误码 来源。  |
| `public/roadshow-simulator.js`                                                                                                         | `SCENARIO_PRESETS`；本 runbook §6 五场景与之 byte-equivalent。                |
| `public/debug.html`                                                                                                                    | Debug Console；C4-B/C/D wiring；source 下拉、Roadshow Visual Board、Raw JSON viewer。 |
| `tests/roadshow/roadshowHttpIngest.test.ts`                                                                                            | §7.4 错误概览的可执行 mirror（unit test 等价）。                                |
| `DECISION_LOG.md` DEC-062 / DEC-063 / DEC-064 / DEC-065 / DEC-066                                                                       | 治理 baseline；本 runbook 引用条款均来自这些 DEC。                              |
| `Docs/39_HIMO_Data_Governance_and_Collection_Readiness.md`                                                                              | 真实采集 14 项 readiness gate；本 runbook **不**消费、**不**取代。                |

---

## 13. Rehearsal / Fallback / Recording — Pointer to Doc 46

> 本节为 **post-baseline 扩展**（baseline `230b951`，WP-A1 落地）：把 §9 候选 C5-D / C5-E 升级为已交付的 Doc 46 引用，**不**修改本文件 §0..§12 任何原文，**不**修改 non-claims / safety 边界。
>
> This section is a **post-baseline extension** (baseline `230b951`, WP-A1 landing): it promotes the §9 candidates C5-D / C5-E into a reference to the now-delivered Doc 46. It does NOT modify §0..§12 of this document and does NOT touch non-claims / safety boundaries.

### 13.1 Relationship to Doc 46

| 项 / Field | 取值 / Value |
| --- | --- |
| 目标文件 / Target | `Docs/46_Roadshow_Rehearsal_Script.md` |
| 状态 / Status | Operational · Rehearsal Script · Non-frozen · Roadshow-only · Not implementation approval |
| 关系 / Relationship | Doc 46 是 Doc 44 的**使用层 / consumption layer**；遇到具体技术 / Origin / endpoint / 错误码问题仍以 Doc 44 §5–§8 / §11 / §12 为准。Doc 46 仅提供：5 分钟剧本 / Joi State Narrative talk track / scenario 讲解 / 失败兜底话术 / 录屏计划 / 禁止话术。 |
| Doc 44 替代关系 / Replacement | **不替代** Doc 44；不替代 Doc 44 §5 preflight checklist；不替代 Doc 44 §6 scenario 字段表；不替代 Doc 44 §7 manual test commands；不替代 Doc 44 §8 failure triage 表；不替代 Doc 44 §10 non-claims；不替代 Doc 44 §11 Appendix A RoadshowSignal schema 速查；不替代 Doc 44 §12 Appendix B mirror references。 |
| C5-D 状态 | **landed** as Doc 46（rehearsal script）。 |
| C5-E 状态 | **partially landed**（fallback / recording plan summary 已写入 Doc 46 §6 / §7；runtime / UI 双面权衡仍需未来独立 DEC 推进 emitter 自动回退等行为变更）。 |
| 阅读顺序 / Reading order | (a) Doc 44 §1–§12 → (b) Doc 46 §0–§11 → (c) 演练前 owner 复审两份文档 §Document Status / Expiry 触发条件 |

### 13.2 Fallback Mode Summary（高层摘要 / high-level summary）

> 详尽 fallback playbook 在 Doc 46 §6 + §10.2 Mermaid。本节仅是 Doc 44 层面的速查。
>
> Detailed fallback playbook lives in Doc 46 §6 + §10.2 Mermaid. This subsection is only the Doc 44-level cheatsheet.

- **主通道**：`apple_bridge` (MacBook Pro emitter → SSH tunnel → POST → VPS ingester → Presence Console)
- **备通道 1**：浏览器本地 `demo_simulator`（不走 HTTP，不依赖 MacBook，不依赖 VPS ingest）
- **备通道 2**：历史录屏回放 + 口头讲解
- **备通道 3**：纯口播 — 直接讲设计哲学，不演 demo
- **通用绿色按钮**：任何拿不准的状况 → 切 `demo_simulator` → 复现 → 若 simulator 也异常 → 退到纯口播
- **不在台上 debug 代码 / Never debug code on stage**

### 13.3 Recording Plan Summary（高层摘要 / high-level summary）

> 详尽录屏计划在 Doc 46 §7。本节仅是 Doc 44 层面的速查。
>
> Detailed recording plan lives in Doc 46 §7. This subsection is only the Doc 44-level cheatsheet.

- **录什么**：Presence Console **窗口录制**（不全屏）；可选 Owner 讲解音轨
- **不录什么**：终端 / SSH tunnel 窗口 / Cursor IDE / 任何含 API key / `.env` 路径 / 完整 `sessionId` 字符串的画面
- **存储**：`~/joi-roadshow-recordings/<YYYY-MM-DD>/` 本机目录；**不入仓**，**不进** Google Drive mirror，除非 Owner 单独授权
- **保留期**：Owner 决定；建议 ≤ 30 天
- **对外分享**：默认禁止；需 Owner 个人 redaction 一遍
- **不录真实用户数据 / 不录 API key / .env / token**

### 13.4 Non-claims Preservation（safety 边界保持不变）

Doc 44 §10 的全部 ❌ non-claims 在本 §13 中**未被放宽**：

- ❌ 仍不实现真实 Apple capture
- ❌ 仍不接 camera / mic / depth / Vision / CoreML
- ❌ 仍不修改 `src/**` / `public/**` / `tests/**` / `scripts/**` / `DECISION_LOG.md`
- ❌ 仍不新增 endpoint / WebSocket message / ServerMessage 字段
- ❌ 仍不放宽 Origin policy；`JOI_ROADSHOW_INGEST_TRUST_REMOTE` 仍不实现
- ❌ 仍不采集任何 real-user data
- ❌ 仍不贡献 training data
- ❌ 仍不主张 production / legal / privacy / GDPR / PIPL 合规
- ❌ 仍不取代 Doc 39 §15 14 项 readiness gate

Doc 46 与 Doc 44 在 non-claims 上**完全一致**；若两者出现冲突，以更严格者为准。

The §10 non-claims of Doc 44 are NOT relaxed by this §13. Doc 46 mirrors all of them; in case of conflict the stricter wording prevails.

### 13.5 Next Review Trigger（针对本 §13）

本 §13 在以下情形之一发生时需 owner 复审：

- (a) Doc 46 status 从 `Operational · Rehearsal Script · Non-frozen` 变更
- (b) Doc 46 §6 fallback 表或 §7 recording plan 章节出现 owner-approved 重大修订
- (c) `RoadshowSignal` schema 变更（同 Doc 44 §Document Status Expiry 触发）
- (d) DEC-063 endpoint / Origin / `JOI_ROADSHOW_INGEST_ENABLED` 语义变更
- (e) Presence Console DEC-064..071 视觉契约变更
- (f) GAP-07 vendor 选型落地（WP-A3）— Doc 46 §6 fallback 表的「TTS vendor 效果不好」段需同步

---

## Document Footer

- **Author**: Joi runtime owner (single).
- **Created**: 2026-05-20 (UTC+8).
- **Baseline commit at creation**: `7e2e3fd`.
- **Post-baseline extension**: §13 added at baseline `230b951` under Work Package WP-A1 (per PLAN-01 Route A), pointing to the newly landed `Docs/46_Roadshow_Rehearsal_Script.md`.
- **Next review trigger**: 任一 DEC-067..069 / Doc 45 落地、或 DEC-063 endpoint / Origin / `RoadshowSignal` schema 变动；§13 额外触发条件见 §13.5。
- **Lifecycle**: living runbook；允许 in-place 更新；每次更新必须 (a) 走 `joi-after-action-gate.sh verify`，(b) 在文件顶部记录 baseline commit 跃迁，(c) **不**升级为 DEC 也**不**移入 `DOC_MANIFEST.json`，除非 owner 显式授权。
