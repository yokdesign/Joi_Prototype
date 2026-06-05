import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { MockTTSProvider } from "../../src/providers/mockTtsProvider.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { DebugSnapshotDiagnostics } from "../../src/debug/debugSnapshot.js";
import type { ServerMessage } from "../../src/types.js";
import { EventBus } from "../../src/utils/events.js";
import {
  MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE,
  MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE,
} from "../../src/voice/microResponseDebugSnapshotSinkSummarySource.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
} from "../../src/voice/microResponseRuntimeDryRunOpportunity.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE,
  createMicroResponseRuntimeDryRunResultSink,
  type MicroResponseRuntimeDryRunResultSink,
} from "../../src/voice/microResponseRuntimeDryRunResultSink.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
} from "../../src/voice/microResponseRuntimeDryRunSchedulerBridge.js";
import {
  MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE,
} from "../../src/voice/microResponseRuntimeLiveHookCoordinator.js";

const MICRO_RESPONSE_ENV_KEYS = [
  MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
  "JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED",
  "MOCK_LLM_DELAY_MS",
  "FALLBACK_DELAY_MS",
  "MOCK_OUTPUT_MODE",
] as const;

const ALL_REQUIRED_RUNTIME_GATES_ENV = {
  [MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE]: "true",
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE]: "true",
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE]: "true",
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE]: "true",
} as const;

const ALL_GATES_WITH_OBSERVER_ENV = {
  ...ALL_REQUIRED_RUNTIME_GATES_ENV,
  [MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE]: "true",
} as const;

const NOW = 1780622400000;

type HookIntrospection = {
  microResponseRuntimeDryRunResultSinks: Map<string, MicroResponseRuntimeDryRunResultSink>;
};

type DebugSnapshotPayloadForTest = {
  session?: unknown;
  diagnostics?: Record<string, unknown>;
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

function makeFixture(sessionId = "09v-debug-snapshot-session"): {
  readonly sessionId: string;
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
  return { sessionId, sent, tts, orchestrator };
}

async function runCompletedTurn(
  env: Readonly<Record<string, string | undefined>>,
  sessionId = `09v-debug-snapshot-${Math.random().toString(36).slice(2)}`,
): Promise<ReturnType<typeof makeFixture>> {
  setEnv(env);
  const fixture = makeFixture(sessionId);
  fixture.orchestrator.startSession(sessionId, "dev");
  fixture.orchestrator.injectTextTurn(sessionId, "hi");
  await new Promise((resolve) => setTimeout(resolve, 900));
  return fixture;
}

function sinkMap(orchestrator: DuplexOrchestrator): Map<string, MicroResponseRuntimeDryRunResultSink> {
  return (orchestrator as unknown as HookIntrospection).microResponseRuntimeDryRunResultSinks;
}

function snapshotPayload(snapshot: ServerMessage): DebugSnapshotPayloadForTest {
  expect(snapshot.type).toBe("debug_snapshot");
  return snapshot.payload as DebugSnapshotPayloadForTest;
}

function readRepoFile(pathFromRoot: string): string {
  return readFileSync(resolve(process.cwd(), pathFromRoot), "utf8");
}

function safeSinkResult(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    record_id: "09v-result-safe-001",
    request_id: "09v-request-safe-001",
    session_id: "09v-observer-disabled",
    turn_id: "09v-turn-safe-001",
    source: "runtime-live-hook-coordinator-dry-run",
    status: "dry_run_executed",
    final_action: "would_allow",
    reason: "safe_candidate_available",
    selected_asset_id: "asset_ack_safe_001",
    selected_category: "acknowledgement",
    selected_text_label: "acknowledgement_safe",
    gate_state: {
      opportunity_enabled: true,
      scheduler_enabled: true,
      metrics_enabled: false,
      result_sink_enabled: true,
    },
    metrics_summary: {
      trace_count: 1,
      dry_run_total: 1,
      validation_ok: true,
      redaction_status: "summary_only",
      runtime_effect_count: 0,
      playback_started_count: 0,
      client_event_emitted_count: 0,
    },
    evidence_summary: {
      trace_id: "09v-trace-safe-001",
      final_action: "would_allow",
      step_count: 5,
      redacted: true,
      validation_ok: true,
    },
    validation: {
      ok: true,
      errors: [],
      warnings: [],
    },
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
    ...overrides,
  };
}

describe("micro-response debug snapshot summary integration (DEC-103)", () => {
  let previousEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    previousEnv = Object.fromEntries(MICRO_RESPONSE_ENV_KEYS.map((key) => [key, process.env[key]]));
    setEnv({});
  });

  afterEach(() => {
    restoreEnv(previousEnv);
    previousEnv = {};
  });

  it("attaches a sanitized 09P sink summary to getSnapshot diagnostics when the observer gate is enabled", async () => {
    const fixture = await runCompletedTurn(ALL_GATES_WITH_OBSERVER_ENV, "09v-summary-attached");
    const sink = sinkMap(fixture.orchestrator).get("09v-summary-attached");

    expect(sink?.latest()).toMatchObject({
      source: "runtime-live-hook-coordinator-dry-run",
      dry_run_only: true,
      non_client_visible: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      debug_snapshot_attached: false,
    });

    const snapshot = fixture.orchestrator.getSnapshot("09v-summary-attached");
    const diagnostics = snapshotPayload(snapshot).diagnostics ?? {};
    const summary = diagnostics[MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE] as
      | Record<string, unknown>
      | undefined;
    const serializedSummary = JSON.stringify(summary);

    expect(summary).toMatchObject({
      status: "summary_available",
      available: true,
      version: "micro-response-debug-snapshot-sink-summary-source-v1",
      source: "micro_response_runtime_dry_run_result_sink",
      record_count: 1,
      dry_run_only: true,
      non_client_visible: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      scheduler_called: false,
      coordinator_called: false,
      live_hook_called: false,
      raw_records_exposed: false,
    });

    for (const forbidden of [
      "latest_record_id",
      "record_id",
      "turn_id",
      "raw_transcript",
      "rawAudio",
      "audio_path",
      "prompt_wav",
      "reference_audio",
      "clientMessage",
      "serverMessage",
      "debugSnapshot",
      "sessionPayload",
      "/data/joi-voice-lab",
      "data:audio",
      "hi",
    ]) {
      expect(serializedSummary).not.toContain(forbidden);
    }
  });

  it("keeps the snapshot path inert when the observer gate is disabled", () => {
    setEnv({});
    const fixture = makeFixture("09v-observer-disabled");
    const existingSink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });

    fixture.orchestrator.startSession("09v-observer-disabled", "dev");
    existingSink.record(safeSinkResult({ session_id: "09v-observer-disabled" }));
    sinkMap(fixture.orchestrator).set("09v-observer-disabled", existingSink);

    const beforeSummary = existingSink.summary();
    const snapshot = fixture.orchestrator.getSnapshot("09v-observer-disabled");
    const payload = snapshotPayload(snapshot);

    expect(beforeSummary.record_count).toBe(1);
    expect(payload.diagnostics?.[MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE]).toBeUndefined();
  });

  it("does not create a sink or scheduling side effect for snapshot-only requests", () => {
    setEnv({ [MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE]: "true" });
    const fixture = makeFixture("09v-no-existing-sink");

    fixture.orchestrator.startSession("09v-no-existing-sink", "dev");
    const beforeSize = sinkMap(fixture.orchestrator).size;
    const snapshot = fixture.orchestrator.getSnapshot("09v-no-existing-sink");
    const afterSize = sinkMap(fixture.orchestrator).size;

    expect(snapshotPayload(snapshot).diagnostics?.[MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE]).toBeUndefined();
    expect(afterSize).toBe(beforeSize);
    expect(afterSize).toBe(0);
    expect(fixture.tts.calls).toBe(0);
  });

  it("preserves caller-provided diagnostics while adding the micro-response summary namespace", async () => {
    const fixture = await runCompletedTurn(ALL_GATES_WITH_OBSERVER_ENV, "09v-merge-diagnostics");
    const callerDiagnostics = {
      runtime_metrics: {
        status: "ok",
        source: "test-only",
      },
    } satisfies DebugSnapshotDiagnostics;

    const snapshot = fixture.orchestrator.getSnapshot("09v-merge-diagnostics", callerDiagnostics);
    const diagnostics = snapshotPayload(snapshot).diagnostics ?? {};

    expect(diagnostics.runtime_metrics).toEqual(callerDiagnostics.runtime_metrics);
    expect(diagnostics[MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE]).toBeDefined();
  });

  it("does not mutate existing sink records while creating repeated debug snapshots", async () => {
    const fixture = await runCompletedTurn(ALL_GATES_WITH_OBSERVER_ENV, "09v-no-mutate");
    const sink = sinkMap(fixture.orchestrator).get("09v-no-mutate");
    const beforeLatest = sink?.latest();
    const beforeSummary = sink?.summary();

    fixture.orchestrator.getSnapshot("09v-no-mutate");
    fixture.orchestrator.getSnapshot("09v-no-mutate");

    expect(sink?.latest()).toEqual(beforeLatest);
    expect(sink?.summary()).toEqual(beforeSummary);
    expect(sink?.summary().record_count).toBe(1);
  });

  it("keeps getSnapshot source away from sink lazy creation, coordinator calls, endpoint code, and contract files", () => {
    const orchestratorSource = readRepoFile("src/orchestrator/duplexOrchestrator.ts");
    const getSnapshotStart = orchestratorSource.indexOf("  getSnapshot(");
    const getSnapshotEnd = orchestratorSource.indexOf("  private handleTurnActions", getSnapshotStart);
    const getSnapshotSource = orchestratorSource.slice(getSnapshotStart, getSnapshotEnd);
    const protocolSource = readRepoFile("src/websocket/protocol.ts");
    const typesSource = readRepoFile("src/types.ts");

    expect(getSnapshotStart).toBeGreaterThanOrEqual(0);
    expect(getSnapshotEnd).toBeGreaterThan(getSnapshotStart);
    expect(getSnapshotSource).not.toContain("getMicroResponseRuntimeDryRunResultSink(");
    expect(getSnapshotSource).not.toContain("runMicroResponseRuntimeLiveHookCoordinator");
    expect(getSnapshotSource).not.toContain("maybeRunMicroResponseRuntimeLiveHook");
    expect(getSnapshotSource).not.toContain("streamSpeak");
    expect(getSnapshotSource).not.toContain("audio");
    expect(protocolSource).toContain("payload: z.object({}).optional()");
    expect(typesSource).toContain('type: "debug_snapshot"');
  });
});
