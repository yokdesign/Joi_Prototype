import { createServer } from "node:http";
import WebSocket from "ws";
import { loadRunArtifactBundle } from "../logging/runRecorder.js";
import { buildKpiSummary } from "./reportKpis.js";
import { startWebSocketServer } from "../websocket/server.js";

const totalMs = Number(process.env.SIM_MS ?? 30 * 60 * 1000);
const frameMs = 20;
const sessionId = process.env.SESSION_ID ?? "sim-session-1";
const speechWindowMs = 1400;
const silenceWindowMs = 700;
const cycleMs = speechWindowMs + silenceWindowMs;
const mode = process.env.MODE ?? "pilot";

async function main(): Promise<void> {
  const externalUrl = process.env.WS_URL;
  const embedded = !externalUrl;
  const runningServer = embedded ? startWebSocketServer(await pickFreePort()) : undefined;
  const wsUrl = externalUrl ?? `ws://127.0.0.1:${(runningServer?.server.address() as { port: number }).port}`;
  const ws = new WebSocket(wsUrl);
  let seq = 0;
  const startAt = Date.now();

  await onceOpen(ws);

  ws.on("message", (buf) => {
    const msg = JSON.parse(buf.toString()) as { type: string; payload?: Record<string, unknown> };
    if (["session_started", "turn_started", "turn_finished", "metrics", "error", "stop_playback", "event"].includes(msg.type)) {
      console.log(msg.type, msg.payload);
    }
  });

  ws.send(
    JSON.stringify({
      type: "start_session",
      sessionId,
      seq: seq++,
      timestamp: Date.now(),
      payload: { mode }
    })
  );

  const timer = setInterval(() => {
    const elapsed = Date.now() - startAt;
    if (elapsed >= totalMs) {
      clearInterval(timer);
      ws.send(
        JSON.stringify({
          type: "debug_snapshot",
          sessionId,
          seq: seq++,
          timestamp: Date.now(),
          payload: {}
        })
      );
      setTimeout(() => ws.close(), 500);
      return;
    }

    const phase = elapsed % cycleMs;
    const speaking = phase < speechWindowMs;
    const pcm = createFrame(speaking ? 2200 : 120);
    ws.send(
      JSON.stringify({
        type: "audio_chunk",
        sessionId,
        seq: seq++,
        timestamp: Date.now(),
        payload: {
          pcm16Base64: Buffer.from(pcm.buffer).toString("base64"),
          sampleRate: 16000,
          channels: 1,
          frameMs
        }
      })
    );

    if (elapsed > 0 && elapsed % 20000 < frameMs) {
      ws.send(
        JSON.stringify({
          type: "inject_text_turn",
          sessionId,
          seq: seq++,
          timestamp: Date.now(),
          payload: {
            text: "我最近工作压力很大，但我还是想继续说。"
          }
        })
      );
    }
  }, frameMs);

  await onceClose(ws);
  console.log(`simulation done: ${(Date.now() - startAt) / 1000}s`);

  if (runningServer) {
    await runningServer.close();
    const bundle = await loadRunArtifactBundle(runningServer.runId);
    const summary = buildKpiSummary(bundle, sessionId);
    console.log(JSON.stringify({ runId: runningServer.runId, artifactsDir: runningServer.artifactsDir, kpis: summary }, null, 2));
  }
}

function createFrame(level: number): Int16Array {
  const samples = new Int16Array(320);
  for (let i = 0; i < samples.length; i += 1) {
    const noise = Math.round((Math.random() - 0.5) * 500);
    samples[i] = Math.max(-32768, Math.min(32767, level + noise));
  }
  return samples;
}

function onceOpen(ws: WebSocket): Promise<void> {
  return new Promise((resolve) => ws.on("open", () => resolve()));
}

function onceClose(ws: WebSocket): Promise<void> {
  return new Promise((resolve) => ws.on("close", () => resolve()));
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

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
