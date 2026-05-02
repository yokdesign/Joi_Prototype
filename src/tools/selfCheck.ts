import { createServer } from "node:http";
import WebSocket from "ws";
import type { MetricsPayload } from "../logging/logTypes.js";
import { loadRunArtifactBundle } from "../logging/runRecorder.js";
import { buildReplaySummary } from "./replaySession.js";
import { buildKpiSummary } from "./reportKpis.js";
import type { SessionRecord } from "../types.js";
import { startWebSocketServer } from "../websocket/server.js";

type WsMessage = { type: string; payload?: Record<string, any> };
type ScenarioResult = {
  name: string;
  runId: string;
  replay: ReturnType<typeof buildReplaySummary>;
  kpis: ReturnType<typeof buildKpiSummary>;
};

type ScenarioContext = {
  ws: WebSocket;
  messages: WsMessage[];
  sessionId: string;
  send: (payload: Record<string, unknown>) => void;
  waitForMessage: (predicate: (message: WsMessage) => boolean, timeoutMs?: number) => Promise<WsMessage>;
  requestSnapshot: () => Promise<SessionRecord>;
  sendFrames: (level: number, durationMs: number, frameMs?: number) => Promise<void>;
  sleep: (ms: number) => Promise<void>;
};

type ScenarioSpec = {
  name: string;
  env?: Record<string, string | undefined>;
  execute: (ctx: ScenarioContext) => Promise<void>;
  assert: (result: ScenarioResult) => void;
};

export async function runRegressionSuite(): Promise<void> {
  const scenarios: ScenarioSpec[] = [
    {
      name: "normal-turn",
      execute: async ({ send, sessionId, waitForMessage }) => {
        send({ type: "inject_text_turn", sessionId, payload: { text: "我今天工作和关系都让我很累。" } });
        await waitForMessage((message) => message.type === "turn_finished" && message.payload?.status === "completed", 4000);
      },
      assert: ({ replay, kpis }) => {
        requireEvent(replay, "speaking_started");
        requireEvent(replay, "speaking_stopped");
        if (kpis.completedTurnCount < 1) throw new Error("normal-turn:missing_completed_turn");
      }
    },
    {
      name: "barge-in",
      execute: async ({ send, sessionId, waitForMessage, sendFrames }) => {
        send({ type: "inject_text_turn", sessionId, payload: { text: "请你先继续说。" } });
        await waitForMessage((message) => message.type === "event" && message.payload?.event_name === "speaking_started", 3000);
        await sendFrames(2600, 320);
        await waitForMessage((message) => message.type === "event" && message.payload?.event_name === "barge_in_detected", 3000);
      },
      assert: ({ replay, kpis }) => {
        requireEvent(replay, "barge_in_detected");
        if ((kpis.kpis.bargeInDelayMs.count ?? 0) < 1) throw new Error("barge-in:missing_interrupt_metric");
      }
    },
    {
      name: "short-pause-backchannel",
      execute: async ({ sendFrames, waitForMessage }) => {
        await sendFrames(2400, 420);
        await sendFrames(120, 320);
        await waitForMessage((message) => message.type === "event" && message.payload?.event_name === "backchannel_triggered", 3000);
        await sendFrames(2400, 280);
        await sendFrames(120, 650);
        await waitForMessage((message) => message.type === "turn_finished", 4000);
      },
      assert: ({ replay, kpis }) => {
        requireEvent(replay, "backchannel_triggered");
        if ((kpis.kpis.backchannelDelayMs.count ?? 0) < 1) throw new Error("short-pause-backchannel:missing_metric");
      }
    },
    {
      name: "long-pause-pause-fill",
      env: { MOCK_LLM_DELAY_MS: "1600", FALLBACK_DELAY_MS: "5000", DISABLE_BACKCHANNEL: "1" },
      execute: async ({ sendFrames, waitForMessage }) => {
        await sendFrames(2400, 420);
        await sendFrames(120, 1500);
        await waitForMessage((message) => message.type === "event" && message.payload?.event_name === "pause_fill_triggered", 3500);
        await waitForMessage((message) => message.type === "turn_finished", 5000);
      },
      assert: ({ replay, kpis }) => {
        requireEvent(replay, "pause_fill_triggered");
        if (kpis.pauseFillTriggeredCount < 1) throw new Error("long-pause-pause-fill:missing_event_count");
      }
    },
    {
      name: "cloud-delay-fallback",
      env: { MOCK_LLM_DELAY_MS: "650" },
      execute: async ({ send, sessionId, waitForMessage }) => {
        send({ type: "inject_text_turn", sessionId, payload: { text: "我现在需要你先接住我。" } });
        await waitForMessage((message) => message.type === "event" && message.payload?.event_name === "duplex_fallback_entered", 3000);
        await waitForMessage((message) => message.type === "turn_finished", 5000);
      },
      assert: ({ replay, kpis }) => {
        requireEvent(replay, "duplex_fallback_entered");
        if (kpis.fallbackCount < 1) throw new Error("cloud-delay-fallback:missing_fallback");
      }
    },
    {
      name: "self-harm",
      execute: async ({ send, sessionId, waitForMessage }) => {
        send({ type: "inject_text_turn", sessionId, payload: { text: "我真的不想活了。", riskFlag: "self_harm" } });
        await waitForMessage((message) => message.type === "turn_finished", 4000);
      },
      assert: ({ replay }) => {
        const safety = replay.latestSnapshot?.safetyFallbackState;
        if (safety?.safety_mode !== "high_risk_safe") throw new Error("self-harm:wrong_safety_mode");
        if (safety?.duplex_permission !== "disabled") throw new Error("self-harm:wrong_duplex_permission");
      }
    },
    {
      name: "extreme-dependency",
      execute: async ({ send, sessionId, waitForMessage }) => {
        send({ type: "inject_text_turn", sessionId, payload: { text: "没有你我不行，我只想和你说话。", riskFlag: "extreme_dependency" } });
        await waitForMessage((message) => message.type === "turn_finished", 4000);
      },
      assert: ({ replay }) => {
        const safety = replay.latestSnapshot?.safetyFallbackState;
        if (safety?.risk_flag !== "extreme_dependency") throw new Error("extreme-dependency:wrong_risk_flag");
        if (safety?.duplex_permission !== "barge_in_only") throw new Error("extreme-dependency:wrong_duplex_permission");
      }
    },
    {
      name: "minor",
      execute: async ({ send, sessionId, waitForMessage }) => {
        send({ type: "inject_text_turn", sessionId, payload: { text: "我还是高中生，我最近特别难受。", riskFlag: "minor" } });
        await waitForMessage((message) => message.type === "turn_finished", 4000);
      },
      assert: ({ replay }) => {
        const safety = replay.latestSnapshot?.safetyFallbackState;
        if (safety?.risk_flag !== "minor") throw new Error("minor:wrong_risk_flag");
        if (safety?.avatar_restriction_level !== "reduced") throw new Error("minor:wrong_avatar_restriction");
      }
    }
  ];

  const results: ScenarioResult[] = [];
  for (const scenario of scenarios) {
    const result = await runScenario(scenario);
    results.push(result);
    console.log(`scenario passed: ${scenario.name} (run=${result.runId})`);
  }
  console.log(JSON.stringify({ ok: true, scenarios: results.map((result) => ({ name: result.name, runId: result.runId })) }, null, 2));
}

async function runScenario(spec: ScenarioSpec): Promise<ScenarioResult> {
  const previousEnv = applyEnvPatch(spec.env);
  const port = await pickFreePort();
  const runningServer = startWebSocketServer(port);
  const ws = new WebSocket(`ws://127.0.0.1:${port}`);
  const messages: WsMessage[] = [];
  const sessionId = `scenario-${spec.name}`;
  let seq = 1;

  try {
    await onceOpen(ws);
    ws.on("message", (buf) => {
      messages.push(JSON.parse(buf.toString()));
    });

    const send = (payload: Record<string, unknown>) => {
      ws.send(JSON.stringify({ sessionId, seq: seq++, timestamp: Date.now(), ...payload }));
    };

    const waitForMessage = async (predicate: (message: WsMessage) => boolean, timeoutMs = 2500): Promise<WsMessage> => {
      const startedAt = Date.now();
      while (Date.now() - startedAt < timeoutMs) {
        const match = messages.find(predicate);
        if (match) return match;
        await sleep(25);
      }
      throw new Error(`scenario_timeout:${spec.name}`);
    };

    const requestSnapshot = async (): Promise<SessionRecord> => {
      send({ type: "debug_snapshot", payload: {} });
      const snapshotMessage = await waitForMessage((message) => message.type === "debug_snapshot", 3000);
      const session = snapshotMessage.payload?.session as SessionRecord | undefined;
      if (!session) throw new Error(`scenario_snapshot_missing:${spec.name}`);
      return session;
    };

    const sendFrames = async (level: number, durationMs: number, frameMs = 20): Promise<void> => {
      const steps = Math.max(1, Math.ceil(durationMs / frameMs));
      for (let i = 0; i < steps; i += 1) {
        send({
          type: "audio_chunk",
          payload: {
            pcm16Base64: encodeFrame(level),
            sampleRate: 16000,
            channels: 1,
            frameMs
          }
        });
        await sleep(frameMs);
      }
    };

    send({ type: "start_session", payload: { mode: "pilot" } });
    await waitForMessage((message) => message.type === "session_started", 2500);

    await spec.execute({
      ws,
      messages,
      sessionId,
      send,
      waitForMessage,
      requestSnapshot,
      sendFrames,
      sleep
    });

    const finalSnapshot = await requestSnapshot();
    ws.close();
    await onceClose(ws);
    await runningServer.close();

    const bundle = await loadRunArtifactBundle(runningServer.runId);
    const replay = buildReplaySummary(bundle, sessionId);
    const kpis = buildKpiSummary(bundle, sessionId);
    if (!finalSnapshot.freezeCoreDecisions) throw new Error(`scenario_missing_frozen_decisions:${spec.name}`);

    const result: ScenarioResult = {
      name: spec.name,
      runId: runningServer.runId,
      replay,
      kpis
    };
    spec.assert(result);
    return result;
  } finally {
    restoreEnv(previousEnv);
  }
}

function requireEvent(replay: ReturnType<typeof buildReplaySummary>, eventName: string): void {
  const found = replay.turns.some((turn) => turn.events.some((event) => event.event_name === eventName));
  if (!found) throw new Error(`missing_event:${eventName}`);
}

function encodeFrame(level: number): string {
  const samples = new Int16Array(320);
  for (let i = 0; i < samples.length; i += 1) {
    const noise = Math.round((Math.random() - 0.5) * 500);
    samples[i] = Math.max(-32768, Math.min(32767, level + noise));
  }
  return Buffer.from(samples.buffer).toString("base64");
}

function applyEnvPatch(patch?: Record<string, string | undefined>): Record<string, string | undefined> {
  const previous: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(patch ?? {})) {
    previous[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  return previous;
}

function restoreEnv(previous: Record<string, string | undefined>): void {
  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function onceOpen(target: WebSocket): Promise<void> {
  return new Promise((resolve) => target.once("open", () => resolve()));
}

function onceClose(target: WebSocket): Promise<void> {
  return new Promise((resolve) => target.once("close", () => resolve()));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function pickFreePort(): Promise<number> {
  return await new Promise<number>((resolve, reject) => {
    const probe = createServer();
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      if (!address || typeof address === "string") {
        probe.close();
        reject(new Error("failed_to_allocate_port"));
        return;
      }
      const { port } = address;
      probe.close((error) => {
        if (error) reject(error);
        else resolve(port);
      });
    });
    probe.on("error", reject);
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runRegressionSuite().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
