import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
} from "../../src/voice/microResponseRuntimeDryRunOpportunity.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
} from "../../src/voice/microResponseRuntimeDryRunSchedulerBridge.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE,
  createMicroResponseRuntimeDryRunResultSink,
  createMicroResponseRuntimeDryRunResultSinkNoop,
} from "../../src/voice/microResponseRuntimeDryRunResultSink.js";
import {
  runMicroResponseRuntimeAutoOpportunityDryRun,
} from "../../src/voice/microResponseRuntimeAutoOpportunityWiring.js";
import type {
  MicroResponseRuntimeAutoOpportunityWiringInput,
} from "../../src/voice/microResponseRuntimeAutoOpportunityWiring.js";
import {
  MICRO_RESPONSE_RUNTIME_LIVE_HOOK_COORDINATOR_VERSION,
  MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE,
  formatMicroResponseRuntimeLiveHookCoordinatorResult,
  isMicroResponseRuntimeLiveHookEnabled,
  runMicroResponseRuntimeLiveHookCoordinator,
  validateMicroResponseRuntimeLiveHookInput,
} from "../../src/voice/microResponseRuntimeLiveHookCoordinator.js";

const NOW = 1780626600000;

const LIVE_ONLY_ENV = {
  [MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE]: "true",
};

const ALL_GATES_ENV = {
  [MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE]: "true",
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE]: "true",
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE]: "true",
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE]: "true",
};

function safeInput(
  overrides: Partial<MicroResponseRuntimeAutoOpportunityWiringInput> = {},
): MicroResponseRuntimeAutoOpportunityWiringInput {
  return {
    sessionId: "session-09q",
    turnId: "turn-09q",
    source_event: "turn_finished",
    main_voice_state: "idle",
    playback_active: false,
    user_speaking: false,
    user_speaking_confidence: 0,
    interruption_candidate: false,
    recent_micro_response_ids: [],
    recent_output_trace_summary: {
      channel: "none",
      active: false,
      text_hash: null,
    },
    requested_category: "acknowledgement",
    safety_mode: "normal",
    risk_flag: "none",
    created_at_ms: NOW,
    ...overrides,
  };
}

function readRepoFile(path: string): string {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

function unsafeOpcPath(): string {
  return ["/data", "joi-voice-lab", "assets", "micro-response", "unsafe.wav"].join("/");
}

describe("microResponseRuntimeLiveHookCoordinator", () => {
  it("keeps the live hook gate disabled by default and enabled only by literal true", () => {
    expect(MICRO_RESPONSE_RUNTIME_LIVE_HOOK_COORDINATOR_VERSION).toBe(
      "micro-response-runtime-live-hook-coordinator-v1",
    );
    expect(isMicroResponseRuntimeLiveHookEnabled({})).toBe(false);
    expect(isMicroResponseRuntimeLiveHookEnabled(LIVE_ONLY_ENV)).toBe(true);

    for (const value of ["TRUE", "True", "1", "yes", "false", ""]) {
      expect(isMicroResponseRuntimeLiveHookEnabled({
        [MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE]: value,
      })).toBe(false);
    }
  });

  it("no-ops when the live hook gate is off and does not call the dry-run coordinator", () => {
    let called = false;
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    const result = runMicroResponseRuntimeLiveHookCoordinator(safeInput(), {
      envLike: {},
      resultSink: sink,
      runAutoOpportunity: () => {
        called = true;
        return runMicroResponseRuntimeAutoOpportunityDryRun(safeInput(), { envLike: ALL_GATES_ENV });
      },
    });

    expect(result.status).toBe("blocked_by_live_hook_gate");
    expect(called).toBe(false);
    expect(sink.list()).toEqual([]);
    expect(result).toMatchObject({
      adapter_only: true,
      live_runtime_hook: false,
      orchestrator_hook: false,
      runtime_wired: false,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      debug_snapshot_attached: false,
    });
  });

  it("no-ops before dry-run execution when required opportunity, scheduler, or sink gates are off", () => {
    const cases = [
      {
        name: "sink gate off",
        envLike: {
          [MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE]: "true",
          [MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE]: "true",
          [MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE]: "true",
        },
        status: "blocked_by_result_sink_gate",
      },
      {
        name: "opportunity gate off",
        envLike: {
          [MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE]: "true",
          [MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE]: "true",
          [MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE]: "true",
        },
        status: "blocked_by_opportunity_gate",
      },
      {
        name: "scheduler gate off",
        envLike: {
          [MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE]: "true",
          [MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE]: "true",
          [MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE]: "true",
        },
        status: "blocked_by_scheduler_gate",
      },
    ] as const;

    for (const item of cases) {
      let called = false;
      const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
      const result = runMicroResponseRuntimeLiveHookCoordinator(safeInput(), {
        envLike: item.envLike,
        resultSink: sink,
        runAutoOpportunity: () => {
          called = true;
          return runMicroResponseRuntimeAutoOpportunityDryRun(safeInput(), { envLike: ALL_GATES_ENV });
        },
      });

      expect(result.status, item.name).toBe(item.status);
      expect(called, item.name).toBe(false);
      expect(sink.list(), item.name).toEqual([]);
    }
  });

  it("requires an explicit enabled sink instance and remains inert when it is missing or disabled", () => {
    const missingSink = runMicroResponseRuntimeLiveHookCoordinator(safeInput(), {
      envLike: ALL_GATES_ENV,
      resultSink: null,
    });
    const disabledSink = createMicroResponseRuntimeDryRunResultSinkNoop();
    const disabledResult = runMicroResponseRuntimeLiveHookCoordinator(safeInput(), {
      envLike: ALL_GATES_ENV,
      resultSink: disabledSink,
    });

    expect(missingSink.status).toBe("blocked_missing_result_sink");
    expect(disabledResult.status).toBe("blocked_result_sink_disabled");
    expect(disabledSink.list()).toEqual([]);
  });

  it("rejects missing or unsafe runtime state before the dry-run coordinator is called", () => {
    let called = false;
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    const unsafe = {
      ...safeInput(),
      raw_transcript: "raw user transcript",
      audio_path: unsafeOpcPath(),
    } as unknown as MicroResponseRuntimeAutoOpportunityWiringInput;
    const result = runMicroResponseRuntimeLiveHookCoordinator(unsafe, {
      envLike: ALL_GATES_ENV,
      resultSink: sink,
      runAutoOpportunity: () => {
        called = true;
        return runMicroResponseRuntimeAutoOpportunityDryRun(safeInput(), { envLike: ALL_GATES_ENV });
      },
    });

    expect(validateMicroResponseRuntimeLiveHookInput(unsafe).ok).toBe(false);
    expect(result.status).toBe("blocked_invalid_input");
    expect(called).toBe(false);
    expect(sink.list()).toEqual([]);
  });

  it("calls the 09M-N coordinator only with safe validated input", () => {
    let calledInput: MicroResponseRuntimeAutoOpportunityWiringInput | null = null;
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    const result = runMicroResponseRuntimeLiveHookCoordinator(safeInput(), {
      envLike: ALL_GATES_ENV,
      now: () => NOW,
      resultSink: sink,
      runAutoOpportunity: (input, options) => {
        calledInput = input;
        expect(validateMicroResponseRuntimeLiveHookInput(input).ok).toBe(true);
        return runMicroResponseRuntimeAutoOpportunityDryRun(input, options);
      },
    });

    expect(result.status).toBe("dry_run_completed_sink_recorded");
    expect(calledInput).toMatchObject({
      sessionId: "session-09q",
      turnId: "turn-09q",
      source_event: "turn_finished",
    });
  });

  it("records only sanitized 09P sink metadata when all required gates are on", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    const result = runMicroResponseRuntimeLiveHookCoordinator(safeInput(), {
      envLike: ALL_GATES_ENV,
      now: () => NOW,
      resultSink: sink,
    });
    const latest = sink.latest();
    const serialized = JSON.stringify(latest);

    expect(result.status).toBe("dry_run_completed_sink_recorded");
    expect(result.auto_opportunity_result?.status).toBe("dry_run_executed");
    expect(result.result_sink_recorded).toBe(true);
    expect(latest).toMatchObject({
      source: "runtime-live-hook-coordinator-dry-run",
      session_id: "session-09q",
      turn_id: "turn-09q",
      status: "dry_run_executed",
      dry_run_only: true,
      non_client_visible: true,
      non_session_payload: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      debug_snapshot_attached: false,
    });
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
    ]) {
      expect(serialized).not.toContain(forbidden);
    }
    expect(formatMicroResponseRuntimeLiveHookCoordinatorResult(result)).toEqual(expect.arrayContaining([
      "adapter_only:true",
      "live_runtime_hook:false",
      "orchestrator_hook:false",
      "runtime_wired:false",
      "result_sink_recorded:true",
      "runtime_effect:false",
      "playback_started:false",
      "client_event_emitted:false",
    ]));
  });

  it("converts dry-run coordinator errors into safe internal status and sanitized sink records", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    const result = runMicroResponseRuntimeLiveHookCoordinator(safeInput(), {
      envLike: ALL_GATES_ENV,
      resultSink: sink,
      runAutoOpportunity: () => {
        throw new Error("private scheduler details must not escape");
      },
    });

    expect(result.status).toBe("blocked_by_dry_run_error");
    expect(result.result_sink_recorded).toBe(true);
    expect(sink.latest()).toMatchObject({
      status: "blocked_by_dry_run_error",
      final_action: "blocked_by_dry_run_error",
      reason: "dry_run_exception",
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      debug_snapshot_attached: false,
    });
    expect(JSON.stringify(sink.latest())).not.toContain("private scheduler details");
  });

  it("keeps multiple explicit sink instances isolated and uses no hidden global state", () => {
    const sinkA = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    const sinkB = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW + 1 });

    runMicroResponseRuntimeLiveHookCoordinator(safeInput({ sessionId: "session-a" }), {
      envLike: ALL_GATES_ENV,
      resultSink: sinkA,
    });
    runMicroResponseRuntimeLiveHookCoordinator(safeInput({ sessionId: "session-b" }), {
      envLike: ALL_GATES_ENV,
      resultSink: sinkB,
    });

    expect(sinkA.list()).toHaveLength(1);
    expect(sinkB.list()).toHaveLength(1);
    expect(sinkA.latest()?.session_id).toBe("session-a");
    expect(sinkB.latest()?.session_id).toBe("session-b");
  });

  it("does not import or require orchestrator, WebSocket, client/server contracts, debug, provider, audio, OPC, or public surfaces", () => {
    const source = readRepoFile("src/voice/microResponseRuntimeLiveHookCoordinator.ts");

    expect(source).not.toMatch(/from "\.\.\/orchestrator|from '\.\.\/orchestrator/);
    expect(source).not.toMatch(/from "\.\.\/websocket|from '\.\.\/websocket/);
    expect(source).not.toMatch(/from "\.\.\/debug|from '\.\.\/debug/);
    expect(source).not.toMatch(/from "\.\.\/providers|from '\.\.\/providers/);
    expect(source).not.toMatch(/from "\.\.\/types|from '\.\.\/types/);
    expect(source).not.toMatch(/from "node:fs"|from 'node:fs'|from "node:path"|from 'node:path'/);
    expect(source).not.toMatch(/fetch\(|new WebSocket|XMLHttpRequest|new Audio|Audio\(|createElement\(["']audio|streamSpeak|synthesize|CosyVoiceTtsProvider|DuplexOrchestrator/);
    expect(source).not.toContain("/api/");
    expect(source).not.toContain(unsafeOpcPath());
  });
});
