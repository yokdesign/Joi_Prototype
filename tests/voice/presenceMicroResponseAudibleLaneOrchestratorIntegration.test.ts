import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { MockTTSProvider } from "../../src/providers/mockTtsProvider.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { ServerMessage } from "../../src/types.js";
import { EventBus } from "../../src/utils/events.js";
import { PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE } from "../../src/voice/presenceMicroResponseAudibleLane.js";

const ENV_KEYS = [PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE, "MOCK_LLM_DELAY_MS", "FALLBACK_DELAY_MS", "MOCK_OUTPUT_MODE"] as const;

class CountingTtsProvider extends MockTTSProvider {
  public calls = 0;

  override async streamSpeak(
    sessionId: string,
    turnId: string,
    text: string,
    onChunk: (chunk: string, isFinal: boolean, timestamp: number) => void,
  ): Promise<void> {
    this.calls += 1;
    await super.streamSpeak(sessionId, turnId, text, onChunk);
  }
}

function setEnv(overrides: Readonly<Record<string, string | undefined>> = {}): void {
  for (const key of ENV_KEYS) delete process.env[key];
  process.env.MOCK_LLM_DELAY_MS = "1";
  process.env.FALLBACK_DELAY_MS = "5000";
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function restoreEnv(snapshot: Readonly<Record<string, string | undefined>>): void {
  for (const key of ENV_KEYS) {
    const value = snapshot[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function makeFixture(sessionId = "presence-lane-session") {
  const bus = new EventBus();
  const sessions = new SessionManager();
  const sent: ServerMessage[] = [];
  const tts = new CountingTtsProvider();
  const orchestrator = new DuplexOrchestrator(bus, sessions, (message) => sent.push(message), undefined, { tts });
  return { sessionId, sent, tts, orchestrator };
}

async function runCompletedTurn(env: Readonly<Record<string, string | undefined>>, sessionId = "presence-lane-session") {
  setEnv(env);
  const fixture = makeFixture(sessionId);
  fixture.orchestrator.startSession(sessionId, "dev");
  fixture.orchestrator.injectTextTurn(sessionId, "在吗");
  await new Promise((resolve) => setTimeout(resolve, 900));
  return fixture;
}

describe("presence micro-response audible lane orchestrator integration (DEC-144)", () => {
  let previousEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    previousEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
    setEnv({});
  });

  afterEach(() => {
    restoreEnv(previousEnv);
    previousEnv = {};
  });

  it("does not emit client-visible presence playback when the gate is off", async () => {
    const fixture = await runCompletedTurn({});
    expect(JSON.stringify(fixture.sent)).not.toContain("presence_micro_response_playback_request");
    expect(fixture.tts.calls).toBe(1);
  });

  it("emits a bounded presence playback request before main TTS and mirrors metadata on turn_finished", async () => {
    const fixture = await runCompletedTurn({ [PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE]: "true" });
    const eventIndex = fixture.sent.findIndex(
      (message) => message.type === "event" && message.payload.event_name === "presence_micro_action",
    );
    const firstTtsIndex = fixture.sent.findIndex((message) => message.type === "tts_chunk");
    const turnFinished = fixture.sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );

    expect(eventIndex).toBeGreaterThan(-1);
    expect(firstTtsIndex).toBeGreaterThan(eventIndex);
    expect(fixture.sent[eventIndex]).toMatchObject({
      type: "event",
      payload: {
        event_name: "presence_micro_action",
        payload: {
          kind: "presence_micro_response_playback_request",
          assetId: "micro_presence_zh_soft_002",
          playbackUri: "/audio/tts-audio/presence-micro-response/micro_presence_zh_soft_002.wav",
          mainResponsePolicy: "main_response_continues",
        },
      },
    });
    expect(turnFinished?.payload.transcript.responseTiming).toMatchObject({
      presenceMicroResponseDecision: "playback_requested",
      presenceMicroResponseDecisionReason: "approved_cached_asset_selected",
      presenceMicroResponseAssetId: "micro_presence_zh_soft_002",
      presenceMicroResponseTruthStatus: "playback_requested_not_yet_observed",
      presenceMicroResponseMainResponsePolicy: "main_response_continues",
    });
    expect(JSON.stringify(fixture.sent)).not.toContain("/data/joi-voice-lab");
    expect(JSON.stringify(fixture.sent)).not.toMatch(/rawAudio|audioBase64|pcm16|audioBlob|audioData|audioBuffer|base64/i);
    expect(fixture.tts.calls).toBe(1);
  });
});
