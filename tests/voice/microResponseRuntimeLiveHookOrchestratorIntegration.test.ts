import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { MockTTSProvider } from "../../src/providers/mockTtsProvider.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { ServerMessage } from "../../src/types.js";
import { EventBus } from "../../src/utils/events.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
} from "../../src/voice/microResponseRuntimeDryRunOpportunity.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE,
  type MicroResponseRuntimeDryRunResultSink,
} from "../../src/voice/microResponseRuntimeDryRunResultSink.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
} from "../../src/voice/microResponseRuntimeDryRunSchedulerBridge.js";
import {
  MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE,
} from "../../src/voice/microResponseRuntimeLiveHookCoordinator.js";

const MICRO_RESPONSE_ENV_KEYS = [
  MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
  "JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED",
  "MOCK_LLM_DELAY_MS",
  "FALLBACK_DELAY_MS",
  "MOCK_OUTPUT_MODE",
] as const;

const ALL_REQUIRED_GATES_ENV = {
  [MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE]: "true",
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE]: "true",
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE]: "true",
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE]: "true",
} as const;

type HookIntrospection = {
  microResponseRuntimeDryRunResultSinks: Map<string, MicroResponseRuntimeDryRunResultSink>;
  maybeRunMicroResponseRuntimeLiveHook: (
    sessionId: string,
    turnId: string,
    sourceEvent: "turn_finished",
  ) => void;
};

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
  for (const key of MICRO_RESPONSE_ENV_KEYS) delete process.env[key];
  process.env.MOCK_LLM_DELAY_MS = "1";
  process.env.FALLBACK_DELAY_MS = "5000";
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function restoreEnv(snapshot: Readonly<Record<string, string | undefined>>): void {
  for (const key of MICRO_RESPONSE_ENV_KEYS) {
    const value = snapshot[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function makeFixture(sessionId = "09r-r2-session"): {
  readonly sessionId: string;
  readonly bus: EventBus;
  readonly sessions: SessionManager;
  readonly sent: ServerMessage[];
  readonly tts: CountingTtsProvider;
  readonly orchestrator: DuplexOrchestrator;
} {
  const bus = new EventBus();
  const sessions = new SessionManager();
  const sent: ServerMessage[] = [];
  const tts = new CountingTtsProvider();
  const orchestrator = new DuplexOrchestrator(
    bus,
    sessions,
    (message) => sent.push(message),
    undefined,
    { tts },
  );
  return { sessionId, bus, sessions, sent, tts, orchestrator };
}

async function runCompletedTurn(
  env: Readonly<Record<string, string | undefined>>,
  sessionId = `09r-r2-${Math.random().toString(36).slice(2)}`,
): Promise<ReturnType<typeof makeFixture>> {
  setEnv(env);
  const fixture = makeFixture(sessionId);
  fixture.orchestrator.startSession(sessionId, "dev");
  fixture.orchestrator.injectTextTurn(sessionId, "hi");
  await new Promise((resolve) => setTimeout(resolve, 900));
  return fixture;
}

function hookIntrospection(orchestrator: DuplexOrchestrator): HookIntrospection {
  return orchestrator as unknown as HookIntrospection;
}

function sinkMap(orchestrator: DuplexOrchestrator): Map<string, MicroResponseRuntimeDryRunResultSink> {
  return hookIntrospection(orchestrator).microResponseRuntimeDryRunResultSinks;
}

function messageShape(messages: readonly ServerMessage[]): readonly Readonly<{
  type: ServerMessage["type"];
  payloadKeys: readonly string[];
}>[] {
  return messages.map((message) => ({
    type: message.type,
    payloadKeys: Object.keys(message.payload ?? {}).sort(),
  }));
}

describe("micro-response runtime live hook orchestrator integration (DEC-101)", () => {
  let previousEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    previousEnv = Object.fromEntries(MICRO_RESPONSE_ENV_KEYS.map((key) => [key, process.env[key]]));
    setEnv({});
  });

  afterEach(() => {
    restoreEnv(previousEnv);
    previousEnv = {};
  });

  it("keeps existing orchestrator behavior unchanged and creates no sink when all micro-response gates are off", async () => {
    const fixture = await runCompletedTurn({});
    const turnFinished = fixture.sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );

    expect(turnFinished?.payload.status).toBe("completed");
    expect(fixture.tts.calls).toBe(1);
    expect(sinkMap(fixture.orchestrator).size).toBe(0);
    expect(JSON.stringify(fixture.sent)).not.toContain("micro_response_runtime_dry_run_result_record");
  });

  it("does not call the 09Q coordinator chain when only partial gates are enabled", async () => {
    const cases = [
      {
        name: "live hook only",
        env: { [MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE]: "true" },
      },
      {
        name: "live hook plus opportunity only",
        env: {
          [MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE]: "true",
          [MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE]: "true",
        },
      },
      {
        name: "live hook plus opportunity plus scheduler but sink gate off",
        env: {
          [MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE]: "true",
          [MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE]: "true",
          [MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE]: "true",
        },
      },
      {
        name: "live hook plus opportunity plus sink but scheduler gate off",
        env: {
          [MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE]: "true",
          [MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE]: "true",
          [MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE]: "true",
        },
      },
    ] as const;

    for (const item of cases) {
      const fixture = await runCompletedTurn(item.env, `09r-r2-partial-${item.name.replace(/\s+/g, "-")}`);
      expect(sinkMap(fixture.orchestrator).size, item.name).toBe(0);
      expect(fixture.tts.calls, item.name).toBe(1);
    }
  });

  it("runs the internal dry-run hook and records only sanitized 09P sink metadata when all required gates are enabled", async () => {
    const fixture = await runCompletedTurn(ALL_REQUIRED_GATES_ENV, "09r-r2-all-gates");
    const sinks = sinkMap(fixture.orchestrator);
    const sink = sinks.get("09r-r2-all-gates");
    const latest = sink?.latest();
    const serializedSink = JSON.stringify(latest);
    const serializedMessages = JSON.stringify(fixture.sent);

    expect(sinks.size).toBe(1);
    expect(latest).toMatchObject({
      source: "runtime-live-hook-coordinator-dry-run",
      session_id: "09r-r2-all-gates",
      status: "dry_run_executed",
      dry_run_only: true,
      non_client_visible: true,
      non_session_payload: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      debug_snapshot_attached: false,
    });
    expect(fixture.tts.calls).toBe(1);

    for (const forbidden of [
      "raw_transcript",
      "rawAudio",
      "audio_path",
      "clientMessage",
      "serverMessage",
      "debugSnapshot",
      "sessionPayload",
      "prompt_wav",
      "/data/joi-voice-lab",
      "data:audio",
      "我听到了",
    ]) {
      expect(serializedSink).not.toContain(forbidden);
    }
    expect(serializedMessages).not.toContain("micro_response_runtime_dry_run_result_record");
    expect(serializedMessages).not.toContain("runtime-live-hook-coordinator-dry-run");
  });

  it("does not change ServerMessage payload shapes when all required gates are enabled", async () => {
    const gateOff = await runCompletedTurn({}, "09r-r2-shape-off");
    const gateOn = await runCompletedTurn(ALL_REQUIRED_GATES_ENV, "09r-r2-shape-on");

    expect(messageShape(gateOn.sent)).toEqual(messageShape(gateOff.sent));
  });

  it("does not trigger scheduling from debug_snapshot requests", () => {
    setEnv(ALL_REQUIRED_GATES_ENV);
    const fixture = makeFixture("09r-r2-debug-snapshot");

    fixture.orchestrator.startSession("09r-r2-debug-snapshot", "dev");
    const snapshot = fixture.orchestrator.getSnapshot("09r-r2-debug-snapshot");

    expect(snapshot.type).toBe("debug_snapshot");
    expect(sinkMap(fixture.orchestrator).size).toBe(0);
  });

  it("converts missing runtime state into an internal no-op with no sink write", () => {
    setEnv(ALL_REQUIRED_GATES_ENV);
    const fixture = makeFixture("09r-r2-missing-state");

    hookIntrospection(fixture.orchestrator).maybeRunMicroResponseRuntimeLiveHook(
      "09r-r2-missing-state",
      "missing-turn",
      "turn_finished",
    );

    expect(sinkMap(fixture.orchestrator).size).toBe(0);
    expect(fixture.sent).toEqual([]);
  });

  it("keeps sink state isolated across orchestrator instances and clears session sink on cleanup", async () => {
    const first = await runCompletedTurn(ALL_REQUIRED_GATES_ENV, "09r-r2-instance-a");
    const second = await runCompletedTurn(ALL_REQUIRED_GATES_ENV, "09r-r2-instance-b");
    const firstSinks = sinkMap(first.orchestrator);
    const secondSinks = sinkMap(second.orchestrator);

    expect(firstSinks).not.toBe(secondSinks);
    expect(firstSinks.get("09r-r2-instance-a")?.latest()?.session_id).toBe("09r-r2-instance-a");
    expect(secondSinks.get("09r-r2-instance-b")?.latest()?.session_id).toBe("09r-r2-instance-b");

    first.orchestrator.cleanupSession("09r-r2-instance-a");

    expect(firstSinks.has("09r-r2-instance-a")).toBe(false);
    expect(secondSinks.has("09r-r2-instance-b")).toBe(true);
  });
});
