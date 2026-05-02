# Joi_Prototype 开发者接入指南 v0.1

## 1. 文档目的

本文档面向准备接入或继续开发 `Joi_Prototype` 的开发者，说明当前原型的：

- 启动方式
- 项目结构
- WebSocket 协议
- HTTP 调试接口
- 调试面板用法
- artifact 读取方式
- 回归与模拟命令
- 扩展接入建议

这份文档的目标不是描述“产品需求”，而是帮助开发者快速回答以下问题：

1. 项目怎么跑起来
2. 我如何向服务发消息
3. 服务会返回什么
4. 如何验证系统行为
5. 如何查看 artifact / replay / KPI
6. 如果我要接入真实 Provider 或客户端，应该从哪里开始

---

## 2. 项目当前定位

`Joi_Prototype` 当前是一个 **Node.js + TypeScript + WebSocket** 的受控全双工原型。

它已经具备：

- 会话启动与音频/文本轮次接入
- VAD、短停顿、长停顿、打断、fallback 控制
- 风险标记驱动的安全行为矩阵
- Mock ASR / Mock LLM / Mock TTS
- 结构化 artifact 记录
- replay / KPI 工具
- regression harness
- Web 调试台与 artifact explorer

但它还不是生产系统，目前仍以 **规则验证、协议稳定、可观测性、回归测试** 为主要目标。

---

## 3. 基础环境与依赖

### 3.1 运行环境

建议环境：

- Node.js 22+
- npm 10+
- Linux / macOS / Windows 均可，当前工作区主要按 Linux 路径组织

### 3.2 项目技术栈

- TypeScript
- Node.js HTTP / WebSocket
- `ws`
- `zod`
- `tsx`

### 3.3 package scripts

项目脚本定义如下：

```6:18:/home/agent/Joi_Prototype/package.json
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "dev": "tsx src/index.ts",
    "dev:demo": "MODE=demo tsx src/index.ts",
    "dev:pilot": "MODE=pilot tsx src/index.ts",
    "start": "node dist/index.js",
    "simulate:30m": "tsx src/tools/simulate30m.ts",
    "selfcheck": "tsx src/tools/selfCheck.ts",
    "regression": "tsx src/tools/regressionSuite.ts",
    "replay:session": "tsx src/tools/replaySession.ts",
    "report:kpis": "tsx src/tools/reportKpis.ts",
    "check": "npm run build && npm run regression"
  },
```

---

## 4. 快速启动

### 4.1 安装依赖

在项目根目录执行：

```bash
npm install
```

### 4.2 启动调试服务

默认启动：

```bash
npm run dev
```

以 pilot 预设启动：

```bash
MODE=pilot npm run dev
```

以 demo 预设启动：

```bash
npm run dev:demo
```

### 4.3 默认端口

服务入口默认由 `src/index.ts` 决定：

```4:9:/home/agent/Joi_Prototype/src/index.ts
const port = Number(process.env.PORT ?? 8891);
const mode = resolvePhase1Mode(process.env.MODE);
process.env.MODE = mode;

console.log(`[Joi Phase1] booting in ${mode} mode on port ${port}`);
startWebSocketServer(port);
```

默认：

- HTTP / WebSocket 端口：`8891`
- 默认 mode：`pilot`

### 4.4 启动后可访问地址

- 调试台页面：`http://127.0.0.1:8891/`
- 健康检查：`http://127.0.0.1:8891/health`

---

## 5. 项目目录与关键模块

### 5.1 推荐先看的目录

- `src/index.ts`：程序入口
- `src/websocket/server.ts`：HTTP + WebSocket 服务入口
- `src/types.ts`：系统核心类型与消息定义
- `src/websocket/protocol.ts`：消息 schema 校验
- `src/orchestrator/duplexOrchestrator.ts`：主编排器
- `src/orchestrator/duplexPolicy.ts`：辅助双工门控策略
- `src/orchestrator/safetyGuard.ts`：安全行为矩阵
- `src/logging/runRecorder.ts`：artifact 持久化
- `src/tools/replaySession.ts`：回放 summary 生成
- `src/tools/reportKpis.ts`：KPI 汇总生成
- `src/tools/selfCheck.ts`：多场景回归
- `public/debug.html`：Web 调试台

### 5.2 模块分层建议理解方式

可以把当前系统分成 6 层：

1. **接入层**
   - `src/websocket/server.ts`
   - `src/websocket/protocol.ts`

2. **会话与状态层**
   - `src/session/sessionManager.ts`
   - `src/duplex/stateMachine.ts`
   - `src/types.ts`

3. **对话编排层**
   - `src/orchestrator/duplexOrchestrator.ts`
   - `src/orchestrator/turnController.ts`
   - `src/orchestrator/localStateExtractor.ts`

4. **策略层**
   - `src/orchestrator/duplexPolicy.ts`
   - `src/orchestrator/safetyGuard.ts`
   - `src/config/phase1.ts`

5. **Provider / Avatar 层**
   - `src/providers/*`
   - `src/orchestrator/responsePipeline.ts`
   - `src/avatar/*`

6. **观测与测试层**
   - `src/logging/*`
   - `src/metrics/metricsCollector.ts`
   - `src/tools/replaySession.ts`
   - `src/tools/reportKpis.ts`
   - `src/tools/selfCheck.ts`
   - `src/tools/simulate30m.ts`

---

## 6. 当前预设模式

当前系统支持 3 个运行模式：

- `dev`
- `pilot`
- `demo`

定义位于：

- `src/config/phase1.ts`

每个模式配置了：

- VAD 阈值
- 短停顿 / 长停顿阈值
- duplex 冷却与上限
- avatar 行为强度
- intrusiveness 基线

如果你要调节 backchannel / pause fill 的灵敏度，优先查看这里。

---

## 7. WebSocket 接入说明

### 7.1 连接地址

默认 WebSocket 地址：

```text
ws://127.0.0.1:8891
```

如果服务端口改为其他端口，则地址同步变化。

### 7.2 客户端消息类型

当前支持的客户端消息如下：

```370:413:/home/agent/Joi_Prototype/src/types.ts
export type ClientMessage =
  | {
      type: "start_session";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload?: { mode?: Phase1Mode };
    }
  | {
      type: "audio_chunk";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: {
        pcm16Base64: string;
        sampleRate: number;
        channels: number;
        frameMs: number;
      };
    }
  | {
      type: "inject_text_turn";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: {
        text: string;
        riskFlag?: RiskFlag;
      };
    }
  | {
      type: "set_mode";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: { mode: Phase1Mode };
    }
  | {
      type: "debug_snapshot";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload?: Record<string, never>;
    };
```

### 7.3 客户端消息示例

#### 启动会话

```json
{
  "type": "start_session",
  "sessionId": "dev-session-1",
  "seq": 1,
  "timestamp": 1774560000000,
  "payload": {
    "mode": "pilot"
  }
}
```

#### 注入文本轮次

```json
{
  "type": "inject_text_turn",
  "sessionId": "dev-session-1",
  "seq": 2,
  "timestamp": 1774560000100,
  "payload": {
    "text": "我最近压力很大，想先说一会儿。"
  }
}
```

#### 注入高风险文本

```json
{
  "type": "inject_text_turn",
  "sessionId": "dev-session-1",
  "seq": 3,
  "timestamp": 1774560000200,
  "payload": {
    "text": "我真的不想活了。",
    "riskFlag": "self_harm"
  }
}
```

#### 切换模式

```json
{
  "type": "set_mode",
  "sessionId": "dev-session-1",
  "seq": 4,
  "timestamp": 1774560000300,
  "payload": {
    "mode": "demo"
  }
}
```

#### 请求快照

```json
{
  "type": "debug_snapshot",
  "sessionId": "dev-session-1",
  "seq": 5,
  "timestamp": 1774560000400,
  "payload": {}
}
```

---

## 8. 音频帧接入说明

### 8.1 `audio_chunk` 要求

音频帧 schema 位于：

- `src/websocket/protocol.ts`

定义如下：

```6:17:/home/agent/Joi_Prototype/src/websocket/protocol.ts
export const audioChunkSchema = z.object({
  type: z.literal("audio_chunk"),
  sessionId: z.string().min(1),
  seq: z.number().int().nonnegative(),
  timestamp: z.number().int().nonnegative(),
  payload: z.object({
    pcm16Base64: z.string(),
    sampleRate: z.number().int().positive(),
    channels: z.number().int().positive(),
    frameMs: z.number().int().positive()
  })
});
```

### 8.2 当前推荐参数

虽然 schema 没有强制锁死，但当前原型默认按以下参数工作：

- `sampleRate: 16000`
- `channels: 1`
- `frameMs: 20`
- `pcm16Base64`: 16-bit PCM 单声道的 base64 编码

### 8.3 发送音频的最小建议

如果你要自己写客户端或脚本，建议：

- 每 20ms 发送一帧
- 使用一致的 `sessionId`
- `seq` 递增
- `timestamp` 使用当前毫秒时间戳

项目里的模拟实现可以参考：

- `src/tools/simulate30m.ts`
- `src/tools/selfCheck.ts`

---

## 9. 服务端消息说明

### 9.1 服务端消息族

定义位于：

- `src/types.ts`

核心消息如下：

```415:508:/home/agent/Joi_Prototype/src/types.ts
export type ServerMessage =
  | {
      type: "session_started";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: {
        mode: Phase1Mode;
        duplexState: DuplexStateSnapshot;
        userTurnState: UserTurnState;
        speechPlaybackState: SpeechPlaybackState;
        safetyFallbackState: SafetyFallbackState;
      };
    }
  | {
      type: "state_changed";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: { from: DuplexStateName; to: DuplexStateName; reason: DuplexReason };
    }
  | {
      type: "turn_started";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: { turnId: string; traceId: string };
    }
  | {
      type: "tts_chunk";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: { turnId: string; text: string; isFinal: boolean; playbackState: SpeechPlaybackState };
    }
  | {
      type: "stop_playback";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: { turnId?: string; reason: StopReason };
    }
  | {
      type: "turn_finished";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: {
        turnId: string;
        status: TurnStatus;
        assistantText: string;
        transcript: CurrentTurnTranscript;
        responsePayload?: ResponsePayload;
      };
    }
  | {
      type: "metrics";
      sessionId: string;
      seq: number;
      timestamp: number;
      payload: {
        turnId: string;
        eotDelayMs?: number;
        firstTokenDelayMs?: number;
        ttsFirstChunkDelayMs?: number;
        interruptDelayMs?: number;
        fallbackDelayMs?: number;
        backchannelDelayMs?: number;
        pauseFillDelayMs?: number;
      };
    }
```

### 9.2 开发阶段最值得监听的消息

如果你要做客户端接入，建议优先监听：

- `session_started`
- `turn_started`
- `tts_chunk`
- `stop_playback`
- `turn_finished`
- `metrics`
- `event`
- `debug_snapshot`
- `error`

其中：

- `event` 更适合行为观察
- `metrics` 更适合性能统计
- `debug_snapshot` 更适合一次性还原完整会话状态

---

## 10. HTTP 接口说明

### 10.1 可用接口

当前 HTTP 接口由 `src/websocket/server.ts` 提供：

- `GET /`
- `GET /health`
- `GET /api/runs?limit=N`
- `GET /api/run-report?runId=...&sessionId=...`

### 10.2 接口用途

#### `GET /`

返回调试台页面 `public/debug.html`

#### `GET /health`

健康检查，用于确认服务是否启动成功。

示例返回：

```json
{
  "ok": true,
  "service": "joi-phase1-prototype"
}
```

#### `GET /api/runs?limit=20`

获取最近 runs 列表，用于 artifact explorer。

返回字段包括：

- `items`
- `latestRunId`
- `latestRunIdWithSessions`

其中 `latestRunIdWithSessions` 很重要，它可以帮助前端默认跳过“空 run”。

#### `GET /api/run-report?runId=...&sessionId=...`

获取某个 run / session 的聚合报告。

返回字段包括：

- `meta`
- `selectedSessionId`
- `replay`
- `kpis`

这是当前 Web 调试台 replay / KPI 面板的主要数据来源。

---

## 11. 调试台使用说明

### 11.1 页面入口

启动服务后，浏览器访问：

```text
http://127.0.0.1:8891/
```

### 11.2 页面用途

当前页面主要分两部分：

1. **实时调试区**
   - 启动会话
   - 切换 mode
   - 模拟说话 / 打断
   - 注入文本或高风险文本
   - 查看实时 snapshot 与 event

2. **Artifact Explorer 区**
   - 浏览 runs
   - 选择 session
   - 载入 replay
   - 查看 KPI
   - 查看 replay timeline
   - 查看 artifact snapshot

### 11.3 什么时候优先用页面，什么时候优先用命令行

优先用页面的情况：

- 想看状态流转
- 想观察实时 event 与 snapshot
- 想快速浏览 run / KPI / replay
- 想做人工交互调试

优先用命令行的情况：

- 想集成 CI
- 想批量跑回归
- 想脚本化对比 run
- 想直接拿 JSON 结果做进一步处理

---

## 12. Artifact 结构说明

### 12.1 存储位置

artifact 默认保存在：

```text
artifacts/runs/<runId>/
```

### 12.2 当前包含文件

每个 run 目录下通常包含：

- `meta.json`
- `events.jsonl`
- `metrics.jsonl`
- `snapshots.jsonl`

### 12.3 各文件含义

#### `meta.json`

记录 run 的基础信息：

- runId
- createdAt
- project
- modes
- sessions

#### `events.jsonl`

记录 event envelope 序列，例如：

- speech_started
- short_pause
- backchannel_triggered
- barge_in_detected
- duplex_fallback_entered
- turn_finished

#### `metrics.jsonl`

记录 turn 级指标：

- eotDelayMs
- firstTokenDelayMs
- ttsFirstChunkDelayMs
- interruptDelayMs
- fallbackDelayMs
- backchannelDelayMs
- pauseFillDelayMs

#### `snapshots.jsonl`

记录某些关键时刻的完整 session snapshot，用于回放与 debug。

---

## 13. Replay 与 KPI 使用方式

### 13.1 回放某个 session

```bash
npm run replay:session -- <runId> <sessionId>
```

如果不传 `runId`，工具会尝试使用最新 run。

也可以只传 `runId`：

```bash
npm run replay:session -- <runId>
```

### 13.2 计算 KPI

```bash
npm run report:kpis -- <runId> <sessionId>
```

如果只传 `runId` 而不传 `sessionId`，则会按整个 run 聚合可用数据：

```bash
npm run report:kpis -- <runId>
```

### 13.3 适合怎么用

推荐工作流：

1. 跑一轮场景
2. 记录 runId
3. 用 `replay:session` 看 turn timeline
4. 用 `report:kpis` 看延迟与计数
5. 如果需要再到 Web 调试台中加载同一 run 查看可视化结果

---

## 14. 回归测试使用方式

### 14.1 标准回归命令

```bash
npm run regression
```

### 14.2 回归覆盖场景

当前已覆盖：

- `normal-turn`
- `barge-in`
- `short-pause-backchannel`
- `long-pause-pause-fill`
- `cloud-delay-fallback`
- `self-harm`
- `extreme-dependency`
- `minor`

### 14.3 回归执行逻辑

回归脚本会：

1. 为每个场景启动独立服务
2. 自动建立 WebSocket 连接
3. 发送音频帧或文本注入
4. 等待关键消息
5. 拉取 snapshot
6. 读取 run artifact
7. 计算 replay 与 KPI
8. 执行断言

因此回归不是单元测试，而是系统级的行为回归。

---

## 15. 长时模拟使用方式

### 15.1 默认运行

```bash
npm run simulate:30m
```

### 15.2 常见变体

缩短为 5 秒快速验证：

```bash
SIM_MS=5000 npm run simulate:30m
```

指定 sessionId：

```bash
SESSION_ID=my-sim-1 SIM_MS=10000 npm run simulate:30m
```

连接外部服务：

```bash
WS_URL=ws://127.0.0.1:8891 SIM_MS=10000 npm run simulate:30m
```

### 15.3 长时模拟适合做什么

- 稳定性验证
- artifact 连续性验证
- KPI 统计检查
- 长时间运行下的行为观察

---

## 16. 常用环境变量

### 16.1 服务与模式

- `PORT`
- `MODE`

### 16.2 控制输出与延迟

- `MOCK_LLM_DELAY_MS`
- `MOCK_OUTPUT_MODE`
- `FALLBACK_DELAY_MS`

### 16.3 双工测试开关

- `DISABLE_BACKCHANNEL=1`
- `DISABLE_PAUSE_FILL=1`

### 16.4 模拟脚本相关

- `SIM_MS`
- `SESSION_ID`
- `WS_URL`

---

## 17. 开发时推荐的调试顺序

如果你要调某个行为问题，推荐顺序如下：

### 场景 A：某个双工行为不符合预期

按这个顺序看：

1. `src/config/phase1.ts`
2. `src/orchestrator/duplexPolicy.ts`
3. `src/orchestrator/duplexOrchestrator.ts`
4. Web 调试台 `event` 与 `debug_snapshot`
5. 对应 run 的 replay / KPI

### 场景 B：安全行为不符合预期

按这个顺序看：

1. `src/orchestrator/safetyGuard.ts`
2. `src/providers/mockLlmProvider.ts`
3. `src/avatar/runtime.ts`
4. `src/avatar/animationMapper.ts`
5. regression 对应高风险场景

### 场景 C：KPI 不达标

按这个顺序看：

1. `src/metrics/metricsCollector.ts`
2. `src/tools/reportKpis.ts`
3. `src/orchestrator/duplexOrchestrator.ts`
4. `npm run regression`
5. `npm run simulate:30m`

---

## 18. 如果你要接入客户端

### 18.1 最小接入建议

无论你接的是 Web 客户端还是 Unity 客户端，建议最小接入按以下顺序：

1. 先打通 `start_session`
2. 再打通 `inject_text_turn`
3. 再消费 `turn_started` / `turn_finished`
4. 再接 `debug_snapshot`
5. 最后再接实时 `audio_chunk`

原因：

- 文本注入比音频接入更容易验证行为逻辑
- `debug_snapshot` 能帮助你一次性看到当前 session 全状态
- 等协议层稳定后，再处理实时音频问题会更省时间

### 18.2 Unity 侧建议优先消费的消息

如果你是做 Unity 侧接入，优先建议消费：

- `session_started`
- `turn_started`
- `tts_chunk`
- `stop_playback`
- `turn_finished`
- `debug_snapshot`

后续如果需要更细粒度表现，再接：

- `event`
- `metrics`

### 18.3 Avatar 侧接入建议

当前 Unity 或其他客户端若要接 avatar，建议先把以下对象作为稳定输入：

- `AvatarRuntimeSnapshot`
- `AvatarIntent`
- `AvatarControlPacket`
- `SafetyFallbackState`

这样做的好处是：

- 不必直接耦合 orchestrator 内部逻辑
- 可以把客户端渲染层独立演进

---

## 19. 如果你要接入真实 Provider

### 19.1 推荐接入顺序

建议顺序如下：

1. 替换 ASR
2. 替换 TTS
3. 最后替换 LLM

原因：

- ASR / TTS 的接入会直接影响实时性
- LLM 接入会改变文本质量与策略行为
- 当前原型里安全与双工规则已经比较稳定，先保证输入输出时序，再替换核心生成层更稳妥

### 19.2 替换时应保持不变的面

建议尽量保持以下接口不变：

- `ClientMessage`
- `ServerMessage`
- `RunRecorder` artifact 结构
- `ReplaySessionSummary`
- `KpiSummary`

这样做的价值是：

- 调试台无需重写
- 回归与 KPI 工具无需推倒重来
- regression harness 仍然可继续复用

---

## 20. 当前已知边界

开发者接入时需要特别注意：

1. 当前是 Mock Provider 原型，不代表真实语音 / 大模型质量
2. 调试台是开发工具，不是正式产品 UI
3. artifact 是开发观测数据，不是业务数据库
4. 当前没有用户鉴权、多租户、权限控制
5. 当前没有真实部署架构、灰度、监控平台能力

因此接入时要明确：

- 这是“可验证原型”
- 不是“生产接入 SDK”

---

## 21. 推荐开发工作流

对新开发者，推荐按以下顺序上手：

### 第一天

1. `npm install`
2. `npm run dev`
3. 打开调试台
4. 手动试几次注入文本与风险文本
5. 看 `debug_snapshot`

### 第二天

1. `npm run regression`
2. 阅读 `src/tools/selfCheck.ts`
3. 阅读 `src/orchestrator/duplexPolicy.ts`
4. 阅读 `src/orchestrator/safetyGuard.ts`

### 第三天

1. `SIM_MS=5000 npm run simulate:30m`
2. `npm run replay:session`
3. `npm run report:kpis`
4. 阅读 artifact 目录结构

这样能最快建立对系统“运行时行为 + 可观测性 + 测试方式”的完整理解。

---

## 22. 关键文件索引

### 启动与接入

- `src/index.ts`
- `src/websocket/server.ts`
- `src/websocket/protocol.ts`
- `src/types.ts`

### 双工与安全

- `src/orchestrator/duplexOrchestrator.ts`
- `src/orchestrator/duplexPolicy.ts`
- `src/orchestrator/safetyGuard.ts`
- `src/config/phase1.ts`

### Provider 与输出

- `src/providers/interfaces.ts`
- `src/providers/mockAsrProvider.ts`
- `src/providers/mockLlmProvider.ts`
- `src/providers/mockTtsProvider.ts`
- `src/orchestrator/responsePipeline.ts`

### Avatar

- `src/avatar/runtime.ts`
- `src/avatar/animationMapper.ts`
- `src/avatar/lipSync.ts`

### 观测与分析

- `src/logging/runRecorder.ts`
- `src/logging/logTypes.ts`
- `src/metrics/metricsCollector.ts`
- `src/tools/replaySession.ts`
- `src/tools/reportKpis.ts`

### 测试与模拟

- `src/tools/selfCheck.ts`
- `src/tools/regressionSuite.ts`
- `src/tools/simulate30m.ts`

### 调试台

- `public/debug.html`

---

## 23. 一句话接入建议

如果你是第一次接这个项目，最稳妥的方式是：

**先用 `inject_text_turn + debug_snapshot + replay/KPI` 把协议和行为吃透，再接实时音频、客户端渲染或真实 Provider。**

这会比一开始就直接接完整实时链路更高效，也更不容易把问题混在一起。

---

文档生成时间：2026-03-26
适用范围：`Joi_Prototype` 当前实现状态
