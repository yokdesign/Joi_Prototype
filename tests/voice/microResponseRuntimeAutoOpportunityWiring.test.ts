import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { createDebugSnapshotPayload } from "../../src/debug/debugSnapshot.js";
import { SessionManager } from "../../src/session/sessionManager.js";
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
  MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
} from "../../src/voice/microResponseRuntimeDryRunOpportunity.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
} from "../../src/voice/microResponseRuntimeDryRunSchedulerBridge.js";
import {
  createMicroResponseRuntimeAutoOpportunityWiringNoop,
  evaluateMicroResponseRuntimeAutoOpportunityWiring,
  formatMicroResponseRuntimeAutoOpportunityWiringResult,
  isMicroResponseRuntimeAutoOpportunityWiringEnabled,
  MICRO_RESPONSE_RUNTIME_AUTO_OPPORTUNITY_WIRING_VERSION,
  runMicroResponseRuntimeAutoOpportunityDryRun,
  validateMicroResponseRuntimeAutoOpportunityWiringInput,
} from "../../src/voice/microResponseRuntimeAutoOpportunityWiring.js";
import type {
  MicroResponseRuntimeAutoOpportunityWiringInput,
} from "../../src/voice/microResponseRuntimeAutoOpportunityWiring.js";

const NOW = 1780591200000;
const UPDATED_AT = "2026-06-05T12:00:00.000Z";
const OPPORTUNITY_ENABLED_ENV = {
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE]: "true",
};
const SCHEDULER_ENABLED_ENV = {
  ...OPPORTUNITY_ENABLED_ENV,
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE]: "true",
};
const METRICS_ENABLED_ENV = {
  [MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE]: "true",
};

function safeInput(
  overrides: Partial<MicroResponseRuntimeAutoOpportunityWiringInput> = {},
): MicroResponseRuntimeAutoOpportunityWiringInput {
  return {
    sessionId: "session-09mn",
    turnId: "turn-09mn",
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

function unsafeOpcPath(): string {
  return ["/data", "joi-voice-lab", "assets", "micro-response", "unsafe.wav"].join("/");
}

function readRepoFile(path: string): string {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

describe("microResponseRuntimeAutoOpportunityWiring", () => {
  it("keeps auto opportunity wiring disabled by default and enabled only by the opportunity gate literal true", () => {
    expect(MICRO_RESPONSE_RUNTIME_AUTO_OPPORTUNITY_WIRING_VERSION).toBe(
      "micro-response-runtime-auto-opportunity-wiring-v1",
    );
    expect(isMicroResponseRuntimeAutoOpportunityWiringEnabled({})).toBe(false);
    expect(isMicroResponseRuntimeAutoOpportunityWiringEnabled(OPPORTUNITY_ENABLED_ENV)).toBe(true);
    for (const value of ["TRUE", "True", "1", "yes", "false", ""]) {
      expect(isMicroResponseRuntimeAutoOpportunityWiringEnabled({
        [MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE]: value,
      })).toBe(false);
    }
  });

  it("returns an inert coordinator-only no-op without playback, client events, or live runtime hook", () => {
    const noop = createMicroResponseRuntimeAutoOpportunityWiringNoop();

    expect(noop).toMatchObject({
      wiring_type: "micro_response_runtime_auto_opportunity_wiring",
      dry_run_only: true,
      coordinator_only: true,
      live_runtime_hook: false,
      status: "blocked_by_opportunity_gate",
      opportunity_created: false,
      scheduler_called: false,
      metrics_recorded: false,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      debug_snapshot_attached: false,
    });
  });

  it("blocks all behavior when gates are off", () => {
    const result = runMicroResponseRuntimeAutoOpportunityDryRun(safeInput(), { envLike: {} });

    expect(result.status).toBe("blocked_by_opportunity_gate");
    expect(result.gates.opportunity.enabled).toBe(false);
    expect(result.gates.scheduler.enabled).toBe(false);
    expect(result.gates.metrics.enabled).toBe(false);
    expect(result.opportunity_created).toBe(false);
    expect(result.bridge_result).toBeNull();
    expect(result.scheduler_called).toBe(false);
    expect(result.metrics_record_result).toBeNull();
  });

  it("validates safe runtime summary input and rejects raw transcript, raw assistant text, audio, OPC path, prompt, and reference fields", () => {
    expect(validateMicroResponseRuntimeAutoOpportunityWiringInput(safeInput()).ok).toBe(true);

    for (const extra of [
      { raw_transcript: "raw user transcript" },
      { raw_assistant_text: "assistant raw text" },
      { long_text: "x".repeat(320) },
      { audio_base64: "data:audio/wav;base64,aaaa" },
      { local_audio_path: unsafeOpcPath() },
      { prompt_wav: "prompt.wav" },
      { reference_audio: "reference.wav" },
      { provider_raw_response: { text: "raw provider body" } },
    ]) {
      const validation = validateMicroResponseRuntimeAutoOpportunityWiringInput({
        ...safeInput(),
        ...extra,
      });
      const result = runMicroResponseRuntimeAutoOpportunityDryRun(
        { ...safeInput(), ...extra } as unknown as MicroResponseRuntimeAutoOpportunityWiringInput,
        { envLike: SCHEDULER_ENABLED_ENV },
      );

      expect(validation.ok).toBe(false);
      expect(validation.errors.map((item) => item.code)).toEqual(expect.arrayContaining([
        "E_FORBIDDEN_FIELD_PRESENT",
      ]));
      expect(result.status).toBe("blocked_invalid_input");
      expect(result.scheduler_called).toBe(false);
      expect(result.bridge_result).toBeNull();
    }
  });

  it("creates an opportunity but does not call the scheduler when only the opportunity gate is enabled", () => {
    const result = runMicroResponseRuntimeAutoOpportunityDryRun(
      safeInput({ source_event: "turn_finished" }),
      { envLike: OPPORTUNITY_ENABLED_ENV, now: () => NOW },
    );

    expect(result.status).toBe("blocked_by_scheduler_gate");
    expect(result.opportunity_created).toBe(true);
    expect(result.opportunity_decision?.context).toMatchObject({
      source: "runtime_state",
      source_event: "turn_finished",
      sessionId: "session-09mn",
      turnId: "turn-09mn",
      no_scheduler_call: true,
      no_playback: true,
      no_client_event: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
    });
    expect(result.bridge_result).toBeNull();
    expect(result.scheduler_called).toBe(false);
    expect(result.metrics_recorded).toBe(false);
  });

  it("runs the explicit bridge and produces a dry-run result when opportunity and scheduler gates are enabled", () => {
    const result = runMicroResponseRuntimeAutoOpportunityDryRun(safeInput(), {
      envLike: SCHEDULER_ENABLED_ENV,
      now: () => NOW,
    });

    expect(result.status).toBe("dry_run_executed");
    expect(result.opportunity_created).toBe(true);
    expect(result.scheduler_call_requested).toBe(true);
    expect(result.scheduler_called).toBe(true);
    expect(result.bridge_result?.executed).toBe(true);
    expect(result.bridge_result?.dry_run_decision?.final_action).toBe("no_candidate");
    expect(result.bridge_result?.dry_run_decision?.runtime_effect).toBe(false);
    expect(result.bridge_result?.dry_run_decision?.playback_started).toBe(false);
    expect(result.bridge_result?.dry_run_decision?.client_event_emitted).toBe(false);
    expect(result.bridge_result?.evidence_trace_validation?.ok).toBe(true);
    expect(result.bridge_result?.trace_summary?.redacted).toBe(true);
    expect(result.metrics_recorded).toBe(false);
    expect(formatMicroResponseRuntimeAutoOpportunityWiringResult(result)).toEqual(expect.arrayContaining([
      "coordinator_only:true",
      "live_runtime_hook:false",
      "scheduler_called:true",
      "runtime_effect:false",
      "playback_started:false",
      "client_event_emitted:false",
    ]));
  });

  it("skips record-only metrics when metrics recording is requested but the metrics gate is disabled", () => {
    const lifecycle = createMicroResponseRuntimeMetricsLifecycle({ enabled: true });
    const result = runMicroResponseRuntimeAutoOpportunityDryRun(safeInput(), {
      envLike: SCHEDULER_ENABLED_ENV,
      recordMetrics: true,
      metricsLifecycle: lifecycle,
    });

    expect(result.status).toBe("dry_run_executed_metrics_skipped");
    expect(result.scheduler_called).toBe(true);
    expect(result.metrics_requested).toBe(true);
    expect(result.metrics_recorded).toBe(false);
    expect(result.bridge_result?.metrics_recording_status).toBe("gate_disabled");
    expect(listMicroResponseMetricsSessions(lifecycle)).toEqual([]);
  });

  it("records metrics only through 09G when recordMetrics is explicit and the metrics gate and lifecycle are supplied", () => {
    const lifecycle = createMicroResponseRuntimeMetricsLifecycle({
      enabled: true,
      source_label: "09M-N coordinator test lifecycle",
      now: () => UPDATED_AT,
    });
    const result = runMicroResponseRuntimeAutoOpportunityDryRun(safeInput(), {
      envLike: SCHEDULER_ENABLED_ENV,
      metricsEnvLike: METRICS_ENABLED_ENV,
      recordMetrics: true,
      metricsLifecycle: lifecycle,
      metricsOptions: { updated_at: UPDATED_AT },
    });
    const exported = exportMicroResponseMetricsSummaryForSession(
      lifecycle,
      "session-09mn",
      { updated_at: UPDATED_AT },
    );
    const payload = createDebugSnapshotPayload(new SessionManager().snapshot("session-09mn"));
    const attached = attachPrecomputedMicroResponseSummaryToSnapshotPayload(payload, exported.value);

    expect(result.status).toBe("dry_run_executed_metrics_recorded");
    expect(result.metrics_recorded).toBe(true);
    expect(result.metrics_record_result?.status).toBe("recorded");
    expect(result.metrics_record_result?.summary?.source).toBe("runtime_export");
    expect(exported.ok).toBe(true);
    expect(exported.value.trace_count).toBe(1);
    expect(attached.ok).toBe(true);
    expect(result.debug_snapshot_attached).toBe(false);
    expect(result.runtime_effect).toBe(false);
    expect(result.playback_started).toBe(false);
    expect(result.client_event_emitted).toBe(false);
  });

  it("blocks unsafe runtime states before scheduler execution", () => {
    for (const unsafe of [
      safeInput({ user_speaking: true }),
      safeInput({ playback_active: true }),
      safeInput({ main_voice_state: "playing" }),
      safeInput({ interruption_candidate: true }),
      safeInput({ risk_flag: "self_harm" }),
    ]) {
      const result = runMicroResponseRuntimeAutoOpportunityDryRun(unsafe, {
        envLike: SCHEDULER_ENABLED_ENV,
      });

      expect(result.status).toBe("blocked_no_opportunity");
      expect(result.opportunity_created).toBe(false);
      expect(result.scheduler_called).toBe(false);
      expect(result.bridge_result).toBeNull();
    }
  });

  it("does not auto-wire the coordinator into orchestrator, WebSocket, provider, Debug Console, or public client surfaces", () => {
    for (const path of [
      "src/orchestrator/duplexOrchestrator.ts",
      "src/websocket/server.ts",
      "src/debug/debugSnapshot.ts",
      "src/types.ts",
      "src/providers/interfaces.ts",
      "src/providers/cosyVoiceTtsProvider.ts",
      "src/providers/providerFactory.ts",
      "public/debug.html",
    ]) {
      const source = readRepoFile(path);
      expect(source).not.toContain("microResponseRuntimeAutoOpportunityWiring");
      expect(source).not.toContain("runMicroResponseRuntimeAutoOpportunityDryRun");
      expect(source).not.toContain(MICRO_RESPONSE_RUNTIME_AUTO_OPPORTUNITY_WIRING_VERSION);
    }
  });

  it("keeps the coordinator free of direct playback, endpoint, provider, runtime, network, file, and OPC calls", () => {
    const source = readRepoFile("src/voice/microResponseRuntimeAutoOpportunityWiring.ts");

    expect(source).toContain("evaluateMicroResponseRuntimeDryRunOpportunity");
    expect(source).toContain("runMicroResponseDryRunFromOpportunity");
    expect(source).not.toMatch(/from "\.\.\/orchestrator|from '\.\.\/orchestrator/);
    expect(source).not.toMatch(/from "\.\/microResponseProvider|from '\.\/microResponseProvider/);
    expect(source).not.toMatch(/from "\.\/microResponseMixerPolicy|from '\.\/microResponseMixerPolicy/);
    expect(source).not.toMatch(/from "\.\/noSelfTriggerPolicy|from '\.\/noSelfTriggerPolicy/);
    expect(source).not.toMatch(/fetch\(|new WebSocket|XMLHttpRequest|new Audio|Audio\(|createElement\(["']audio|streamSpeak|synthesize|CosyVoiceTtsProvider|111\.47\.157\.18|8891|8897/);
    expect(source).not.toContain("/api/");
    expect(source).not.toContain(unsafeOpcPath().slice(0, "/data/joi-voice-lab".length));
  });
});
