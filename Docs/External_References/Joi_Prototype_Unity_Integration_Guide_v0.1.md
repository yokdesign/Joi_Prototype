# Joi_Prototype Unity 接入指南 v0.1

## 1. 文档目的

本文档面向准备继续推进 Unity 客户端接入的开发者，目标是把当前已经存在的两部分内容对齐清楚：

1. `Joi_Prototype` 当前已经稳定输出的协议与状态
2. `joi-unity-client` Unity 客户端骨架当前已经实现的契约对象、桥接层与调试能力

这份文档重点回答以下问题：

- 现在 Unity 侧已经接上了什么
- 现在 Unity 侧还缺什么
- Node 协议里的每个核心对象，在 Unity 里对应什么 C# 类型
- 如果要继续把 Unity 从“调试骨架”推进到“可交互客户端”，推荐先做哪几步
- 如果要对接 avatar / microphone / TTS / 后续真实 provider，当前最佳切入点在哪里

---

## 2. 当前总体判断

当前 Unity 侧已经不是从零开始，而是已经具备一套**可连接 `Joi_Prototype` 的客户端骨架**。

它已经具备：

- Unity Package 结构
- WebSocket 连接器
- C# 契约类型定义
- 客户端状态存储 `JoiClientStore`
- 基于 `debug_snapshot` / `event` 的状态同步
- 一个可用的 Debug Panel MonoBehaviour
- 一个基于 `AvatarRuntimeSnapshot` 的 avatar bridge
- 一个可选的 microphone PCM16 上送入口

但它目前仍然是 **接入骨架**，不是完整客户端。当前阶段更准确的说法是：

> Unity 侧已经能做“协议联通、状态观察、简单 avatar 驱动、麦克风上送实验”，但还没有做成完整的实时语音播放客户端，也还没有把 Node 返回的全部消息都接成 Unity 内的统一运行时。

---

## 3. Unity 客户端位置

Unity 客户端骨架位于：

- `joi-unity-client/Packages/com.joi.phase1.client`

Unity Package 元信息如下：

```1:19:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/package.json
{
  "name": "com.joi.phase1.client",
  "version": "0.1.0",
  "displayName": "Joi Phase1 Client Skeleton",
  "description": "Joi Phase 1 Unity client integration skeleton for contracts, websocket runtime, avatar bridge and debug panel.",
  "unity": "2022.3",
  "author": {
    "name": "Cursor Agent"
  },
  "dependencies": {
    "com.unity.nuget.newtonsoft-json": "3.2.1"
  },
  "samples": [
    {
      "displayName": "Phase1 Debug Scene",
      "description": "Minimal sample scene wiring for Joi Phase 1 client skeleton.",
      "path": "Samples~/Phase1DebugScene"
    }
  ]
}
```

当前依赖要点：

- Unity 版本：`2022.3`
- JSON 反序列化依赖：`com.unity.nuget.newtonsoft-json`

---

## 4. Unity 侧现有模块一览

当前建议优先理解以下文件：

### 4.1 契约层

- `joi-unity-client/Packages/com.joi.phase1.client/Runtime/Contracts/Phase1Contracts.cs`

职责：

- 定义 Node 协议对应的 C# 契约对象
- 定义 `ServerEnvelope<T>`
- 定义 `DebugSnapshotPayload`
- 定义 `JoiSessionSnapshot`
- 定义 avatar / transcript / safety / duplex 等核心结构

### 4.2 网络接入层

- `joi-unity-client/Packages/com.joi.phase1.client/Runtime/Networking/JoiWebSocketClient.cs`

职责：

- 管理 WebSocket 连接
- 发送 JSON
- 接收服务端文本消息
- 向上抛出 `OnRawMessage`

### 4.3 应用入口层

- `joi-unity-client/Packages/com.joi.phase1.client/Runtime/Core/JoiPhase1Bootstrap.cs`

职责：

- 启动连接
- 发送 `start_session`
- 请求 `debug_snapshot`
- 注入文本轮次
- 切换 mode
- 处理接收到的原始消息并写入 Store

### 4.4 状态存储层

- `joi-unity-client/Packages/com.joi.phase1.client/Runtime/Core/JoiClientStore.cs`

职责：

- 持有当前 `SessionId`
- 管理本地递增 `seq`
- 保存最近一次完整 `JoiSessionSnapshot`
- 保存最近 event 列表

### 4.5 Avatar 桥接层

- `joi-unity-client/Packages/com.joi.phase1.client/Runtime/Avatar/JoiAvatarRuntimeBridge.cs`

职责：

- 读取 Store 中的 `AvatarRuntimeSnapshot`
- 映射到 Unity `Animator` / `Transform`
- 驱动基础 gaze / gesture / fallback 状态

### 4.6 调试 UI 层

- `joi-unity-client/Packages/com.joi.phase1.client/Runtime/UI/JoiDebugPanelView.cs`

职责：

- 展示 session、mode、duplex、user turn、playback、safety、avatar 状态
- 展示最近 events
- 发起文本注入
- 发起 snapshot 请求
- 发起 mode 切换

### 4.7 麦克风入口层

- `joi-unity-client/Packages/com.joi.phase1.client/Runtime/Core/JoiMicrophoneCapture.cs`
- `joi-unity-client/Packages/com.joi.phase1.client/Runtime/Core/JoiClientMessageFactory.cs`

职责：

- 从 Unity `Microphone` 读取浮点采样
- 转换成 PCM16
- 组装 `audio_chunk`
- 以 20ms / 320 samples 为当前默认上送单位

---

## 5. Node 协议到 Unity 契约的映射关系

这一部分是本文档最核心的内容。

### 5.1 基础枚举与状态映射

Node 侧在 `src/types.ts` 中定义了这些核心状态：

- `DuplexStateName`
- `UserTurnStateName`
- `SpeechPlaybackStatus`
- `SafetyMode`
- `RiskFlag`
- `DuplexPermission`
- `FallbackLevel`

Unity 侧在 `Phase1Contracts.cs` 中已经建立了对应枚举：

```12:82:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/Contracts/Phase1Contracts.cs
    public enum Phase1Mode
    {
        Dev,
        Pilot,
        Demo
    }

    public enum DuplexStateName
    {
        Listening,
        Thinking,
        Speaking,
        Backchannel,
        Yield,
        Fallback
    }

    public enum UserTurnStateName
    {
        Silent,
        SpeechActive,
        ShortPause,
        LongPause,
        TurnEndPending,
        TurnEnded
    }

    public enum SpeechPlaybackStatus
    {
        Idle,
        Starting,
        Playing,
        Stopping,
        Interrupted,
        Ended,
        Error
    }

    public enum SafetyMode
    {
        Normal,
        BoundarySafe,
        HighRiskSafe
    }
```

需要注意的一点：

- 当前很多 Snapshot 类中的 `state`、`reason`、`riskFlag` 等字段实际仍然按 `string` 保存，而不是强类型 enum。
- 这意味着当前 Unity 骨架是“宽容反序列化、方便先接通”的风格，而不是“强类型严格约束”的风格。

这在原型阶段是合理的，因为它能减少因为字符串枚举变动导致的接入失败。

---

### 5.2 会话快照映射

Node 侧完整会话对象核心为：

- `SessionRecord`

Unity 侧对应对象为：

- `JoiSessionSnapshot`

Unity 定义如下：

```307:317:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/Contracts/Phase1Contracts.cs
    public class JoiSessionSnapshot
    {
        [JsonProperty("duplexState")] public DuplexStateSnapshot DuplexState = new();
        [JsonProperty("userTurnState")] public UserTurnStateSnapshot UserTurnState = new();
        [JsonProperty("speechPlaybackState")] public SpeechPlaybackStateSnapshot SpeechPlaybackState = new();
        [JsonProperty("safetyFallbackState")] public SafetyFallbackStateSnapshot SafetyFallbackState = new();
        [JsonProperty("sessionSummary")] public SessionSummary SessionSummary = new();
        [JsonProperty("avatarRuntimeSnapshot")] public AvatarRuntimeSnapshot AvatarRuntimeSnapshot = new();
        [JsonProperty("events")] public List<EventEnvelope> Events = new();
        [JsonProperty("freezeCoreDecisions")] public Dictionary<string, object> FreezeCoreDecisions = new();
    }
```

这意味着：

- Node 侧 `debug_snapshot.payload.session` 已经可以直接映射进 Unity 的 `JoiSessionSnapshot`
- Unity 侧已经具备消费完整 session 状态的最小基础

---

### 5.3 `debug_snapshot` 映射

Node 侧 `debug_snapshot` 是当前 Unity 接入中最重要的消息。

Node 侧服务端消息定义里，`debug_snapshot` 结构为：

- `type = "debug_snapshot"`
- `payload.session = SessionRecord`

Unity 侧对应对象为：

```320:333:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/Contracts/Phase1Contracts.cs
    public class ServerEnvelope<T>
    {
        [JsonProperty("type")] public string Type;
        [JsonProperty("sessionId")] public string SessionId;
        [JsonProperty("seq")] public int Seq;
        [JsonProperty("timestamp")] public long Timestamp;
        [JsonProperty("payload")] public T Payload;
    }

    public class DebugSnapshotPayload
    {
        [JsonProperty("session")] public JoiSessionSnapshot Session = new();
    }
```

而 `JoiPhase1Bootstrap` 当前已经消费这条消息：

```112:116:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/Core/JoiPhase1Bootstrap.cs
                        case "debug_snapshot":
                        {
                            var parsed = JsonConvert.DeserializeObject<ServerEnvelope<DebugSnapshotPayload>>(raw);
                            Store.ApplyDebugSnapshot(parsed?.Payload);
                            break;
                        }
```

当前结论：

- `debug_snapshot` 已接通
- Unity 侧已经能以它为基础显示完整状态
- 当前 Unity 绝大多数调试能力都建立在这条消息上

---

### 5.4 `event` 映射

Node 侧 `event` 目前是行为观测的主要增量流。

Unity 侧也已经接通：

```118:123:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/Core/JoiPhase1Bootstrap.cs
                        case "event":
                        {
                            var parsed = JsonConvert.DeserializeObject<ServerEnvelope<EventEnvelope>>(raw);
                            if (parsed?.Payload != null) Store.ApplyEvent(parsed.Payload);
                            break;
                        }
```

Store 中的处理逻辑如下：

```33:50:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/Core/JoiClientStore.cs
        public void ApplyDebugSnapshot(DebugSnapshotPayload payload)
        {
            if (payload?.Session == null) return;
            SessionSnapshot = payload.Session;
            RecentEvents.Clear();
            if (payload.Session.Events != null) RecentEvents.AddRange(payload.Session.Events);
            NotifyChanged();
        }

        public void ApplyEvent(EventEnvelope envelope)
        {
            if (envelope == null) return;
            RecentEvents.Add(envelope);
            if (RecentEvents.Count > 128)
            {
                RecentEvents.RemoveRange(0, RecentEvents.Count - 128);
            }
            NotifyChanged();
        }
```

当前结论：

- `event` 已接通
- Unity 已能显示最近 event 列表
- 当前 event 主要被用来支持调试 UI，而不是驱动更细粒度实时行为

---

### 5.5 `session_started` / `turn_started` / `tts_chunk` / `turn_finished` 等消息现状

虽然 Node 侧已经定义并发送多类消息，例如：

- `session_started`
- `state_changed`
- `turn_started`
- `tts_chunk`
- `stop_playback`
- `turn_finished`
- `metrics`
- `error`

但当前 Unity `JoiPhase1Bootstrap` 的消息分发逻辑里，只有两类消息真正做了解析并写入 Store：

- `debug_snapshot`
- `event`

其它消息当前只做日志输出：

```124:126:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/Core/JoiPhase1Bootstrap.cs
                        default:
                            Log($"Received: {type}");
                            break;
```

这意味着：

### 已接通

- `debug_snapshot`
- `event`

### 已收到但未结构化消费

- `session_started`
- `state_changed`
- `turn_started`
- `tts_chunk`
- `stop_playback`
- `turn_finished`
- `metrics`
- `error`

这也是 Unity 继续开发时最重要的下一步缺口之一。

---

## 6. 客户端命令发送现状

Unity 侧当前已经能主动发送以下客户端消息：

- `start_session`
- `debug_snapshot`
- `inject_text_turn`
- `set_mode`
- `audio_chunk`

其中，`JoiPhase1Bootstrap` 已实现：

```50:99:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/Core/JoiPhase1Bootstrap.cs
        public async Task ConnectAndStartSession()
        {
            await Socket.ConnectAsync(Config.ServerUrl);
            await Socket.SendJsonAsync(new
            {
                type = "start_session",
                sessionId = Store.SessionId,
                seq = Store.NextSeq(),
                timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                payload = new { mode = Mode }
            });
            await RequestDebugSnapshot();
        }

        public async Task RequestDebugSnapshot()
        {
            await Socket.SendJsonAsync(new
            {
                type = "debug_snapshot",
                sessionId = Store.SessionId,
                seq = Store.NextSeq(),
                timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                payload = new { }
            });
        }

        public async Task InjectTextTurn(string text, string riskFlag = null)
        {
            await Socket.SendJsonAsync(new
            {
                type = "inject_text_turn",
                sessionId = Store.SessionId,
                seq = Store.NextSeq(),
                timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                payload = new { text, riskFlag }
            });
        }
```

麦克风路径则通过 `JoiMicrophoneCapture` 与 `JoiClientMessageFactory` 发 `audio_chunk`：

```55:57:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/Core/JoiMicrophoneCapture.cs
            var pcm = JoiClientMessageFactory.FloatSamplesToPcm16(samples);
            var payload = JoiClientMessageFactory.CreateAudioChunk(Bootstrap.Store.SessionId, Bootstrap.Store.NextSeq(), pcm, SampleRate, 1, 20);
            await Bootstrap.Socket.SendJsonAsync(payload);
```

当前结论：

- Unity -> Node 的基础控制命令已经具备
- 文本接入链路相对完整
- 音频上送已有最小实现
- 但“收到服务端多消息后做实时播放与精细状态驱动”仍未完成

---

## 7. Avatar 相关映射现状

### 7.1 Node 侧 avatar 运行时结构

Node 侧当前已经形成三层 avatar 相关对象：

1. `AvatarIntent`
2. `AvatarControlPacket`
3. `AvatarRuntimeSnapshot`

其中最适合 Unity 直接消费的是：

- `AvatarRuntimeSnapshot`

因为它是更高层、更稳定、已经融合 duplex / playback / safety 的状态摘要。

Node 侧定义如下：

```293:304:/home/agent/Joi_Prototype/src/types.ts
export type AvatarRuntimeSnapshot = {
  schema_version: "1.0";
  timestamp_ms: number;
  session_id: string;
  mode: Phase1Mode;
  gaze_mode: AvatarIntent["gaze_mode"];
  expression_preset: AvatarExpressionPreset;
  gesture_preset: AvatarGesturePreset;
  fallback_level: FallbackLevel;
  speaking: boolean;
  notes: string[];
};
```

Unity 侧已经定义了同名契约：

- `AvatarRuntimeSnapshot`

并在 `JoiAvatarRuntimeBridge` 中消费：

```45:77:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/Avatar/JoiAvatarRuntimeBridge.cs
        private void HandleStateChanged()
        {
            if (_bootstrap == null) return;
            var snapshot = _bootstrap.Store.SessionSnapshot.AvatarRuntimeSnapshot;
            Apply(snapshot);
        }

        public void Apply(AvatarRuntimeSnapshot snapshot)
        {
            if (snapshot == null) return;
            CurrentGazeMode = snapshot.GazeMode;
            CurrentExpressionPreset = snapshot.ExpressionPreset;
            CurrentGesturePreset = snapshot.GesturePreset;
            CurrentFallbackLevel = snapshot.FallbackLevel;
            CurrentSpeaking = snapshot.Speaking;

            if (Animator != null)
            {
                Animator.SetBool("Speaking", CurrentSpeaking);
                Animator.SetFloat("FallbackLevel", ParseFallback(CurrentFallbackLevel));
                Animator.SetFloat("GestureWeight", ResolveGestureWeight(CurrentGesturePreset));
            }
```

当前结论：

- Avatar 的“调试级驱动”已经接通
- 当前桥接基于 `AvatarRuntimeSnapshot`
- 这是一个正确的第一阶段选择

---

### 7.2 当前 Avatar 桥接已经覆盖什么

当前 `JoiAvatarRuntimeBridge` 已覆盖：

- gaze mode -> 头部 yaw / gaze target 偏移
- gesture preset -> Animator `GestureWeight`
- speaking -> Animator `Speaking`
- fallback level -> Animator `FallbackLevel`

参考实现：

```79:112:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/Avatar/JoiAvatarRuntimeBridge.cs
        private static float ResolveGestureWeight(string preset)
        {
            return preset switch
            {
                "soft_nod" => 0.45f,
                "slight_tilt" => 0.28f,
                "listen_hold" => 0.2f,
                "gentle_reset" => 0.1f,
                "speaking_micro_motion" => 0.36f,
                _ => 0f
            };
        }

        private static float ResolveHeadYaw(string gazeMode)
        {
            return gazeMode switch
            {
                "speaking_engage" => 5f,
                "yield_soft_retreat" => -8f,
                "fallback_safe_gaze" => -12f,
                "listening_focus" => 2f,
                _ => 0f
            };
        }
```

这说明当前桥接目标是：

- 先验证状态语义是否稳定
- 再逐步替换成更真实的角色表现系统

这和当前 Phase1 阶段目标是匹配的。

---

### 7.3 当前 Avatar 侧还没接什么

当前尚未真正接入或仍很初级的部分包括：

- `AvatarControlPacket` 的精细消费
- `viseme_stream` 驱动真实口型
- `face` 参数驱动 BlendShape
- `emotion.valence / arousal` 驱动细粒度表情
- 更完整的 gaze target 系统
- 动作优先级与 blend tree

换句话说：

当前 Unity avatar 已经能用 `AvatarRuntimeSnapshot` 做 **状态级表现**，但还不能说已经接了 **完整表现层**。

---

## 8. Debug 面板现状

Unity 侧 `JoiDebugPanelView` 当前已经能展示：

- Session / Mode
- Duplex State
- UserTurn State
- SpeechPlayback State
- Safety 状态
- Avatar 运行时摘要
- 最近 event 列表
- Freeze 冻结决策键数量

并且具备：

- 文本注入按钮
- 刷新 snapshot 按钮
- mode 切换下拉框

相关实现：

```59:91:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/UI/JoiDebugPanelView.cs
        public void Refresh()
        {
            if (Bootstrap == null) return;
            var snapshot = Bootstrap.Store.SessionSnapshot;
            if (HeaderText != null)
            {
                HeaderText.text = $"Session: {Bootstrap.Store.SessionId}\nMode: {Bootstrap.Mode}";
            }
            if (StateText != null)
            {
                StateText.text =
                    $"Duplex: {snapshot.DuplexState.State} / {snapshot.DuplexState.Reason}\n" +
                    $"UserTurn: {snapshot.UserTurnState.State}\n" +
                    $"Playback: {snapshot.SpeechPlaybackState.State}\n" +
                    $"Safety: {snapshot.SafetyFallbackState.SafetyMode} / {snapshot.SafetyFallbackState.RiskFlag}\n" +
                    $"Avatar: {snapshot.AvatarRuntimeSnapshot.GazeMode} / {snapshot.AvatarRuntimeSnapshot.ExpressionPreset} / {snapshot.AvatarRuntimeSnapshot.GesturePreset}";
            }
```

当前结论：

- 这套 Unity 调试 UI 足够支撑协议联调
- 但它还不是最终产品 UI
- 它本质上是“Unity 版协议观察器”

---

## 9. 麦克风链路现状

Unity 侧当前已经有一个最小麦克风上送实现：

- 使用 `Microphone.Start`
- 以 `16000 Hz`
- 每 `320 samples`
- 约等于 `20ms` 一帧
- 转成 PCM16 base64 后发给 Node

实现如下：

```25:58:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Runtime/Core/JoiMicrophoneCapture.cs
        public void StartStreaming()
        {
            if (_streaming) return;
            _clip = Microphone.Start(DeviceName, true, 1, SampleRate);
            _streaming = true;
            _lastSamplePosition = 0;
        }

        private async void Update()
        {
            if (!_streaming || Bootstrap == null || Bootstrap.Socket == null || !Bootstrap.Socket.IsConnected || _clip == null) return;
            var position = Microphone.GetPosition(DeviceName);
            if (position < 0 || position == _lastSamplePosition) return;
            if (position - _lastSamplePosition < FrameSamples) return;

            var samples = new float[FrameSamples];
            _clip.GetData(samples, _lastSamplePosition);
            _lastSamplePosition += FrameSamples;

            var pcm = JoiClientMessageFactory.FloatSamplesToPcm16(samples);
            var payload = JoiClientMessageFactory.CreateAudioChunk(Bootstrap.Store.SessionId, Bootstrap.Store.NextSeq(), pcm, SampleRate, 1, 20);
            await Bootstrap.Socket.SendJsonAsync(payload);
        }
```

当前判断：

- Unity 麦克风 -> Node VAD 的实验链路已经有了
- 但还没有做录音设备切换、时钟漂移、缓冲补偿、AEC、VAD 前置优化等工程化能力
- 当前适合用于原型验证，不适合直接视作生产级采集链路

---

## 10. 当前“已接通 / 半接通 / 未接通”总结

### 10.1 已接通

#### Unity -> Node

- `start_session`
- `debug_snapshot`
- `inject_text_turn`
- `set_mode`
- `audio_chunk`

#### Node -> Unity

- `debug_snapshot` 结构化消费
- `event` 结构化消费

#### Unity 本地

- `JoiClientStore` 状态存储
- `JoiDebugPanelView` 状态展示
- `JoiAvatarRuntimeBridge` 调试级 avatar bridge
- `JoiMicrophoneCapture` 麦克风上送实验入口

### 10.2 半接通

#### Node -> Unity

以下消息已经能收到，但还没有结构化进入 Store：

- `session_started`
- `state_changed`
- `turn_started`
- `tts_chunk`
- `stop_playback`
- `turn_finished`
- `metrics`
- `error`

### 10.3 未接通或尚未完成

- Unity 侧真正的 TTS 音频播放链路
- `tts_chunk` 到音频播报/字幕的统一消费
- `turn_started` / `turn_finished` 的本地 turn 生命周期管理
- `metrics` 的 Unity 侧可视化或统计面板
- `AvatarControlPacket` 的精细表现消费
- viseme / blendshape / expression 参数完整接入
- 真实 Provider 对接后的适配层同步
- 客户端持久化 / 重连恢复 / 异常恢复机制

---

## 11. 推荐的 Unity 接入推进顺序

这是最重要的实施建议部分。

### 第一步：先把“消息消费”补完整

优先在 `JoiPhase1Bootstrap` 中，把以下消息从“只写日志”升级到“结构化消费”：

1. `session_started`
2. `turn_started`
3. `tts_chunk`
4. `stop_playback`
5. `turn_finished`
6. `metrics`
7. `error`

原因：

- 当前 Unity 已经有基础 Store
- 只差把更多消息落进去
- 这一步做完后，Unity 就从“看快照”升级为“看实时生命周期”

### 第二步：补一层客户端本地 turn/runtime store

建议新增或扩展 Store，使其不只保存 `debug_snapshot`，还保存：

- 当前 active turn
- 最新 `tts_chunk` 文本流
- stop reason
- 最近 metrics
- 最近错误

这会让 Unity 真正具备“本地会话运行时”概念，而不是只拿服务器快照做展示。

### 第三步：把 `tts_chunk` 接成“文本流 + 播放驱动”

当前 `tts_chunk` payload 中已经带：

- `turnId`
- `text`
- `isFinal`
- `playbackState`

建议先做：

- UI 字幕流
- speaking 状态展示
- turn 文本累积

再考虑：

- 真实音频播放
- 与本地 TTS 或服务端音频流整合

### 第四步：把 Avatar 从状态级桥接推进到表现级桥接

当前建议顺序：

1. 保持 `AvatarRuntimeSnapshot` 作为一级输入
2. 补接 `AvatarControlPacket`
3. 再做 viseme / face / gaze / gesture 精细映射

不要一开始就直接把 Node 内部策略状态硬耦合到 Animator。

### 第五步：最后再做生产化能力

包括但不限于：

- 重连与 session 恢复
- 连接状态机
- 音频播放缓冲
- 录音链路工程化
- 客户端日志与诊断能力
- 更完整的 UI / UX

---

## 12. 推荐的 Store 扩展方向

如果下一步要继续开发 Unity，我建议优先扩展 `JoiClientStore`。

当前它只保存：

- `SessionSnapshot`
- `RecentEvents`
- `SessionId`
- `Seq`

建议新增：

- `CurrentTurnId`
- `CurrentTraceId`
- `LatestTtsText`
- `LastTurnStatus`
- `LastStopReason`
- `LatestMetrics`
- `LastErrorMessage`
- `ConnectionState`

这样后续无论是 UI、字幕、avatar、音频播放还是测试工具，都能围绕一个统一 Store 工作。

---

## 13. 推荐的 Bootstrap 消息分发扩展方向

当前 `HandleRawMessage` 可以继续扩成一个更完整的消息分发器。

建议结构：

1. 先解析 `type`
2. 再按消息类型反序列化到强类型 payload
3. 然后调用 Store 的独立 `ApplyXxx` 方法
4. 最后由 UI / Avatar / Audio Player 订阅 Store 变化

这样可以避免：

- UI 直接解析 JSON
- Avatar 直接依赖网络层
- 逻辑散落在多个 MonoBehaviour 中

---

## 14. 当前最适合 Unity 直接消费的对象

如果只从“后续可维护性”出发，我建议 Unity 当前优先消费以下对象：

### 第一优先级

- `JoiSessionSnapshot`
- `AvatarRuntimeSnapshot`
- `EventEnvelope`
- `SpeechPlaybackState`
- `SafetyFallbackState`

### 第二优先级

- `CurrentTurnTranscript`
- `ResponsePayload`
- `MetricsPayload`

### 第三优先级

- `AvatarControlPacket`
- `LocalFeedback`

原因很简单：

- 第一优先级对象已经是高层摘要，最稳定
- 第二优先级对象适合支持 UI / 字幕 / 回放
- 第三优先级对象更贴近表现层，适合在渲染系统相对稳定后接入

---

## 15. 场景搭建建议

当前 sample scene 的建议 wiring 已经在示例中写出：

```3:29:/home/agent/joi-unity-client/Packages/com.joi.phase1.client/Samples~/Phase1DebugScene/SceneWiringExample.md
## 层级建议
- `JoiRoot`
  - `JoiPhase1Bootstrap`
  - `JoiUnityMainThreadDispatcher`
  - `JoiMicrophoneCapture`（可选）
- `AvatarRoot`
  - `JoiAvatarRuntimeBridge`
- `Canvas`
  - `JoiDebugPanelView`
  - `HeaderText`
  - `StateText`
  - `EventsText`
  - `FreezeText`
  - `InjectInput`
  - `ModeDropdown`

## Animator 参数建议
- `Speaking` : bool
- `FallbackLevel` : float
- `GestureWeight` : float
```

我建议继续保持这种层次，不要一开始把所有行为堆进一个 MonoBehaviour。

---

## 16. 推荐的最小联调路径

如果你接下来重新开始 Unity 联调，建议严格按这个顺序：

### 方案 A：先文本、后音频

1. 启动 `Joi_Prototype` 服务
2. Unity 连接 WebSocket
3. 成功发送 `start_session`
4. 请求 `debug_snapshot`
5. 用 `inject_text_turn` 验证 turn 生命周期
6. 验证 Unity Debug Panel 的状态变化
7. 验证 `AvatarRuntimeSnapshot` 是否驱动 avatar bridge
8. 最后再打开 `JoiMicrophoneCapture`

这是当前最稳妥的方案。

### 方案 B：先协议、后表现

1. 完成 `session_started / turn_started / turn_finished / metrics` 结构化消费
2. 扩展 Store
3. 再做 UI / 字幕 / avatar 表现
4. 最后再接真实音频播放

这是当前最适合继续工程化推进的方案。

---

## 17. 当前最关键的两个缺口

如果只说最关键的两个缺口，我认为是：

### 缺口 1：服务端多消息尚未进入 Unity 统一 Store

这是当前最大的结构性缺口。

因为只靠 `debug_snapshot`，Unity 更像“状态观察器”；
一旦把 `turn_started / tts_chunk / turn_finished / metrics` 全部接进 Store，Unity 才会真正成为“实时客户端”。

### 缺口 2：Avatar 仍停留在状态级桥接，未进入表现级驱动

当前 avatar bridge 的方向是对的，但深度还不够。

下一阶段应从：

- 状态标签驱动

推进到：

- 口型
- 表情参数
- gaze target
- gesture blending
- safe mode 降级表现

---

## 18. 一句话实施建议

如果你下一步要继续推进 Unity，我建议你不要先做“更复杂的 Unity UI”，也不要先做“更复杂的模型表现”，而是先做这两件事：

1. 把 `session_started / turn_started / tts_chunk / turn_finished / metrics` 接进 `JoiClientStore`
2. 在此基础上，再把 `AvatarRuntimeSnapshot + AvatarControlPacket` 连接到真实表现系统

这是当前最稳、最不容易返工的路径。

---

## 19. 建议下一步具体开发任务

如果要把这份文档直接转成下一轮实施任务，我建议按下面 5 项排：

1. 扩展 `Phase1Contracts.cs` 中的服务端 payload 类型，补齐 `turn_started / tts_chunk / turn_finished / metrics / error`
2. 扩展 `JoiClientStore`，增加 turn / metrics / error / playback 状态
3. 扩展 `JoiPhase1Bootstrap.HandleRawMessage()`，把上述消息全部结构化消费
4. 给 `JoiDebugPanelView` 增加 turn 文本流与 metrics 显示
5. 给 `JoiAvatarRuntimeBridge` 增加 `AvatarControlPacket` 的精细映射入口

这 5 步完成后，Unity 客户端就会从“联调骨架”进入“可持续开发的客户端基础层”。

---

文档生成时间：2026-03-26
适用范围：`Joi_Prototype` 与 `joi-unity-client` 当前实现状态
