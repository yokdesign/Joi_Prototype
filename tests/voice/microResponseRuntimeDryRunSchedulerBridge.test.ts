import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { createDebugSnapshotPayload } from "../../src/debug/debugSnapshot.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import {
  createMicroResponseRuntimeDryRunOpportunityContext,
} from "../../src/voice/microResponseRuntimeDryRunOpportunity.js";
import type {
  MicroResponseRuntimeDryRunOpportunityContext,
  MicroResponseRuntimeDryRunOpportunityInput,
} from "../../src/voice/microResponseRuntimeDryRunOpportunity.js";
import {
  attachPrecomputedMicroResponseSummaryToSnapshotPayload,
} from "../../src/voice/microResponseSnapshotSummaryPrecomputedWiring.js";
import {
  createMicroResponseRuntimeMetricsLifecycle,
  exportMicroResponseMetricsSummaryForSession,
  listMicroResponseMetricsSessions,
} from "../../src/voice/microResponseRuntimeMetricsLifecycle.js";
import {
  MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE,
} from "../../src/voice/microResponseRuntimeMetricsInstrumentation.js";
import {
  createMicroResponseRuntimeDryRunSchedulerBridgeNoop,
  formatMicroResponseRuntimeDryRunSchedulerBridgeResult,
  isMicroResponseRuntimeDryRunSchedulerBridgeEnabled,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_VERSION,
  resolveMicroResponseRuntimeDryRunSchedulerBridgeGate,
  runMicroResponseDryRunFromOpportunity,
  validateMicroResponseRuntimeDryRunSchedulerBridgeInput,
} from "../../src/voice/microResponseRuntimeDryRunSchedulerBridge.js";

const NOW = 1780591200000;
const UPDATED_AT = "2026-06-05T00:00:00.000Z";
const BRIDGE_ENABLED_ENV = {
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE]: "true",
};
const METRICS_ENABLED_ENV = {
  [MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE]: "true",
};

function opportunityInput(
  overrides: Partial<MicroResponseRuntimeDryRunOpportunityInput> = {},
): MicroResponseRuntimeDryRunOpportunityInput {
  return {
    sessionId: "session-09kl",
    turnId: "turn-09kl",
    source: "manual_explicit",
    source_event: "manual_explicit",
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

function opportunityContext(
  overrides: Partial<MicroResponseRuntimeDryRunOpportunityContext> = {},
): MicroResponseRuntimeDryRunOpportunityContext {
  return {
    ...createMicroResponseRuntimeDryRunOpportunityContext(opportunityInput(), { now: () => NOW }),
    ...overrides,
  };
}

function unsafeOpcPath(): string {
  return ["/data", "joi-voice-lab", "assets", "micro-response", "unsafe.wav"].join("/");
}

function readRepoFile(path: string): string {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

describe("microResponseRuntimeDryRunSchedulerBridge", () => {
  it("keeps the bridge gate disabled by default and enabled only by literal true", () => {
    expect(MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_VERSION).toBe(
      "micro-response-runtime-dry-run-scheduler-bridge-v1",
    );
    expect(isMicroResponseRuntimeDryRunSchedulerBridgeEnabled({})).toBe(false);
    expect(isMicroResponseRuntimeDryRunSchedulerBridgeEnabled(BRIDGE_ENABLED_ENV)).toBe(true);
    for (const value of ["TRUE", "True", "1", "yes", "false", ""]) {
      expect(isMicroResponseRuntimeDryRunSchedulerBridgeEnabled({
        [MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE]: value,
      })).toBe(false);
    }
    expect(resolveMicroResponseRuntimeDryRunSchedulerBridgeGate(BRIDGE_ENABLED_ENV)).toEqual({
      env_var: MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
      enabled: true,
    });
  });

  it("returns an inert no-op result without scheduler, playback, metrics, or client events", () => {
    const noop = createMicroResponseRuntimeDryRunSchedulerBridgeNoop("blocked_by_gate");

    expect(noop).toMatchObject({
      bridge_type: "micro_response_runtime_dry_run_scheduler_bridge",
      dry_run_only: true,
      explicit_bridge_call: true,
      executed: false,
      scheduler_called: false,
      scheduler_call_authorized: false,
      metrics_requested: false,
      metrics_recorded: false,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      debug_snapshot_attached: false,
    });
  });

  it("does not call the scheduler when the explicit bridge gate is disabled", () => {
    const result = runMicroResponseDryRunFromOpportunity(opportunityContext(), { envLike: {} });

    expect(result.reason).toBe("blocked_by_gate");
    expect(result.executed).toBe(false);
    expect(result.scheduler_called).toBe(false);
    expect(result.scheduler_call_authorized).toBe(false);
    expect(result.opportunity_no_scheduler_call_acknowledged).toBe(true);
    expect(result.dry_run_decision).toBeNull();
    expect(result.evidence_trace).toBeNull();
    expect(result.runtime_effect).toBe(false);
    expect(result.playback_started).toBe(false);
    expect(result.client_event_emitted).toBe(false);
  });

  it("rejects unsafe raw text, audio, reference, and OPC-local fields before scheduler execution", () => {
    const cases = [
      { raw_transcript: "raw user transcript" },
      { raw_assistant_text: "assistant raw text" },
      { prompt_wav: "prompt.wav" },
      { reference_audio: "reference.wav" },
      { audio_base64: "abc123" },
      { local_audio_path: unsafeOpcPath() },
      { provider_raw_response: { text: "provider raw body" } },
    ];

    for (const extra of cases) {
      const validation = validateMicroResponseRuntimeDryRunSchedulerBridgeInput({
        opportunity_context: opportunityContext(),
        ...extra,
      });
      const result = runMicroResponseDryRunFromOpportunity(
        { opportunity_context: opportunityContext(), ...extra },
        { envLike: BRIDGE_ENABLED_ENV },
      );

      expect(validation.ok).toBe(false);
      expect(result.reason).toBe("blocked_invalid_input");
      expect(result.scheduler_called).toBe(false);
      expect(result.dry_run_decision).toBeNull();
    }
  });

  it("rejects opportunity contexts that no longer preserve 09I dry-run safety sentinels", () => {
    const unsafe = {
      ...opportunityContext(),
      no_scheduler_call: false,
      no_playback: false,
      client_event_emitted: true,
    } as unknown as MicroResponseRuntimeDryRunOpportunityContext;
    const result = runMicroResponseDryRunFromOpportunity(unsafe, { envLike: BRIDGE_ENABLED_ENV });

    expect(result.reason).toBe("blocked_invalid_input");
    expect(result.validation.ok).toBe(false);
    expect(result.validation.errors.map((item) => item.code)).toEqual(expect.arrayContaining([
      "E_REQUIRED_TRUE_FLAG_INVALID",
      "E_REQUIRED_FALSE_FLAG_INVALID",
      "E_OPPORTUNITY_NO_SCHEDULER_FLAG_INVALID",
      "E_OPPORTUNITY_TRANSPORT_FLAG_INVALID",
    ]));
    expect(result.scheduler_called).toBe(false);
  });

  it("explicitly calls the 08M scheduler for a validated opportunity when the bridge gate is enabled", () => {
    const result = runMicroResponseDryRunFromOpportunity(opportunityContext(), {
      envLike: BRIDGE_ENABLED_ENV,
    });

    expect(result.executed).toBe(true);
    expect(result.reason).toBe("executed");
    expect(result.scheduler_called).toBe(true);
    expect(result.scheduler_call_authorized).toBe(true);
    expect(result.opportunity_no_scheduler_call_acknowledged).toBe(true);
    expect(result.dry_run_decision?.final_action).toBe("no_candidate");
    expect(result.dry_run_decision?.reason).toBe("provider_candidate_missing");
    expect(result.dry_run_decision?.runtime_effect).toBe(false);
    expect(result.dry_run_decision?.playback_started).toBe(false);
    expect(result.dry_run_decision?.client_event_emitted).toBe(false);
    expect(result.evidence_trace_validation?.ok).toBe(true);
    expect(result.evidence_trace?.runtime_effect).toBe(false);
    expect(result.trace_summary?.redacted).toBe(true);
    expect(result.metrics_requested).toBe(false);
    expect(result.metrics_record_result).toBeNull();
    expect(formatMicroResponseRuntimeDryRunSchedulerBridgeResult(result)).toEqual(expect.arrayContaining([
      "executed:true",
      "scheduler_called:true",
      "metrics_recording_status:not_requested",
      "runtime_effect:false",
      "playback_started:false",
      "client_event_emitted:false",
      "debug_snapshot_attached:false",
    ]));
  });

  it("keeps metrics unwritten by default even when a lifecycle and metrics gate are supplied", () => {
    const lifecycle = createMicroResponseRuntimeMetricsLifecycle({ enabled: true });
    const result = runMicroResponseDryRunFromOpportunity(opportunityContext(), {
      envLike: BRIDGE_ENABLED_ENV,
      metricsEnvLike: METRICS_ENABLED_ENV,
      metricsLifecycle: lifecycle,
    });

    expect(result.metrics_requested).toBe(false);
    expect(result.metrics_recording_status).toBe("not_requested");
    expect(result.metrics_record_result).toBeNull();
    expect(listMicroResponseMetricsSessions(lifecycle)).toEqual([]);
  });

  it("skips record-only metrics when recordMetrics is explicit but the metrics gate is disabled", () => {
    const lifecycle = createMicroResponseRuntimeMetricsLifecycle({ enabled: true });
    const result = runMicroResponseDryRunFromOpportunity(opportunityContext(), {
      envLike: BRIDGE_ENABLED_ENV,
      recordMetrics: true,
      metricsLifecycle: lifecycle,
    });

    expect(result.reason).toBe("executed_metrics_skipped");
    expect(result.scheduler_called).toBe(true);
    expect(result.metrics_requested).toBe(true);
    expect(result.metrics_recording_status).toBe("gate_disabled");
    expect(result.metrics_record_result).toBeNull();
    expect(listMicroResponseMetricsSessions(lifecycle)).toEqual([]);
  });

  it("can run the explicit opportunity to scheduler to evidence to 09G metrics to 09E export to 09C precomputed snapshot chain", () => {
    const context = opportunityContext();
    const lifecycle = createMicroResponseRuntimeMetricsLifecycle({
      enabled: true,
      source_label: "09K-L bridge test lifecycle",
      now: () => UPDATED_AT,
    });
    const result = runMicroResponseDryRunFromOpportunity(context, {
      envLike: BRIDGE_ENABLED_ENV,
      recordMetrics: true,
      metricsLifecycle: lifecycle,
      metricsEnvLike: METRICS_ENABLED_ENV,
      metricsOptions: { updated_at: UPDATED_AT },
    });
    const exported = exportMicroResponseMetricsSummaryForSession(
      lifecycle,
      context.sessionId,
      { updated_at: UPDATED_AT },
    );
    const payload = createDebugSnapshotPayload(new SessionManager().snapshot(context.sessionId));
    const attached = attachPrecomputedMicroResponseSummaryToSnapshotPayload(
      payload,
      exported.value,
    );

    expect(result.reason).toBe("executed_metrics_recorded");
    expect(result.scheduler_called).toBe(true);
    expect(result.metrics_recorded).toBe(true);
    expect(result.metrics_record_result?.status).toBe("recorded");
    expect(result.metrics_record_result?.summary?.source).toBe("runtime_export");
    expect(exported.ok).toBe(true);
    expect(exported.status).toBe("exported");
    expect(exported.value.source).toBe("runtime_export");
    expect(exported.value.trace_count).toBe(1);
    expect(attached.ok).toBe(true);
    expect(attached.status).toBe("attached");
    expect(attached.value).not.toBe(payload);
    expect(result.debug_snapshot_attached).toBe(false);
    expect(result.playback_started).toBe(false);
    expect(result.client_event_emitted).toBe(false);
  });

  it("does not auto-wire the bridge into runtime, WebSocket, providers, or Debug Console surfaces", () => {
    const orchestratorSource = readRepoFile("src/orchestrator/duplexOrchestrator.ts");

    // DEC-101 allows the orchestrator to read the scheduler gate as part of
    // the 09R-R2 live-hook gate chain, but still forbids direct bridge execution.
    expect(orchestratorSource).toContain("MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE");
    expect(orchestratorSource).not.toContain("runMicroResponseDryRunFromOpportunity");
    expect(orchestratorSource).not.toContain("evaluateMicroResponseDryRunSchedule");

    for (const path of [
      "src/websocket/server.ts",
      "src/debug/debugSnapshot.ts",
      "src/types.ts",
      "src/providers/interfaces.ts",
      "src/providers/cosyVoiceTtsProvider.ts",
      "src/providers/providerFactory.ts",
      "public/debug.html",
    ]) {
      const source = readRepoFile(path);
      expect(source).not.toContain("microResponseRuntimeDryRunSchedulerBridge");
      expect(source).not.toContain(MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE);
    }
  });

  it("keeps the bridge module free of direct runtime, transport, audio, endpoint, and provider-surface calls", () => {
    const source = readRepoFile("src/voice/microResponseRuntimeDryRunSchedulerBridge.ts");

    expect(source).toContain("evaluateMicroResponseDryRunSchedule");
    expect(source).not.toMatch(/from "\.\/microResponseProvider|from '\.\/microResponseProvider/);
    expect(source).not.toMatch(/from "\.\/microResponseMixerPolicy|from '\.\/microResponseMixerPolicy/);
    expect(source).not.toMatch(/from "\.\/noSelfTriggerPolicy|from '\.\/noSelfTriggerPolicy/);
    expect(source).not.toMatch(/fetch\(|new WebSocket|XMLHttpRequest|new Audio|createElement\(["']audio|streamSpeak|synthesize|CosyVoiceTtsProvider|111\.47\.157\.18|8891|8897/);
    expect(source).not.toContain("/api/");
    expect(source).not.toContain(unsafeOpcPath().slice(0, "/data/joi-voice-lab".length));
  });
});
