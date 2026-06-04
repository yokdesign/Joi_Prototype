import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { createDebugSnapshotPayload } from "../../src/debug/debugSnapshot.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { MicroResponseDryRunTraceSummary } from "../../src/voice/microResponseDryRunEvidenceTrace.js";
import {
  attachPrecomputedMicroResponseSummaryToSnapshotPayload,
} from "../../src/voice/microResponseSnapshotSummaryPrecomputedWiring.js";
import {
  createEmptyMicroResponseMetricsLifecycleSnapshot,
  createMicroResponseRuntimeMetricsLifecycle,
  disposeMicroResponseMetricsForSession,
  exportMicroResponseMetricsSummaryForSession,
  getExistingMicroResponseMetricsCollectorForSession,
  getMicroResponseMetricsCollectorForSession,
  isMicroResponseRuntimeMetricsLifecycleEnabled,
  listMicroResponseMetricsSessions,
  MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_VERSION,
  recordMicroResponseDryRunTraceForSession,
  resetMicroResponseMetricsForSession,
  resolveMicroResponseRuntimeMetricsLifecycleGate,
  validateMicroResponseMetricsCollectorForSession,
} from "../../src/voice/microResponseRuntimeMetricsLifecycle.js";
import { validateMicroResponseRuntimeTraceSummary } from "../../src/voice/microResponseRuntimeTraceSummaryExporter.js";

const UPDATED_AT = "2026-06-04T00:00:00.000Z";

function traceSummary(
  overrides: Partial<MicroResponseDryRunTraceSummary> = {},
): MicroResponseDryRunTraceSummary {
  return {
    final_action: "would_allow",
    selected_asset_id: "08c_r2_ack_zh_soft_001.wav",
    selected_text_label: "acknowledgement_safe_label",
    main_blocking_reason: null,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    key_telemetry_labels: [
      "internal_evidence_only",
      "runtime_effect:false",
      "playback_started:false",
      "client_event_emitted:false",
    ],
    step_count: 5,
    redacted: true,
    ...overrides,
  };
}

function lifecycle() {
  return createMicroResponseRuntimeMetricsLifecycle({
    enabled: true,
    source_label: "09E unit test lifecycle",
    now: () => UPDATED_AT,
  });
}

function expectRuntimeExportSafe(summary: unknown) {
  const exported = summary as {
    source?: unknown;
    dry_run_only?: unknown;
    no_audio_playback?: unknown;
    observer_safe?: unknown;
    runtime_effect?: unknown;
    playback_started?: unknown;
    client_event_emitted?: unknown;
    runtime_effect_count?: unknown;
    playback_started_count?: unknown;
    client_event_emitted_count?: unknown;
  };

  expect(exported.source).toBe("runtime_export");
  expect(exported.dry_run_only).toBe(true);
  expect(exported.no_audio_playback).toBe(true);
  expect(exported.observer_safe).toBe(true);
  expect(exported.runtime_effect).toBe(false);
  expect(exported.playback_started).toBe(false);
  expect(exported.client_event_emitted).toBe(false);
  expect(exported.runtime_effect_count).toBe(0);
  expect(exported.playback_started_count).toBe(0);
  expect(exported.client_event_emitted_count).toBe(0);
  expect(validateMicroResponseRuntimeTraceSummary(summary).ok).toBe(true);
}

describe("microResponseRuntimeMetricsLifecycle", () => {
  it("keeps the lifecycle gate disabled by default and enabled only by literal true", () => {
    expect(MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_VERSION).toBe(
      "micro-response-runtime-metrics-lifecycle-v1",
    );
    expect(MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_ENV_GATE).toBe(
      "JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED",
    );
    expect(isMicroResponseRuntimeMetricsLifecycleEnabled({})).toBe(false);
    expect(isMicroResponseRuntimeMetricsLifecycleEnabled({
      [MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_ENV_GATE]: "true",
    })).toBe(true);
    for (const value of ["TRUE", "True", "1", "yes", "false", ""]) {
      expect(isMicroResponseRuntimeMetricsLifecycleEnabled({
        [MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_ENV_GATE]: value,
      })).toBe(false);
    }
    expect(resolveMicroResponseRuntimeMetricsLifecycleGate({
      [MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_ENV_GATE]: "true",
    })).toEqual({
      env_var: MICRO_RESPONSE_RUNTIME_METRICS_LIFECYCLE_ENV_GATE,
      enabled: true,
    });
  });

  it("creates a default-off inert lifecycle", () => {
    const disabled = createMicroResponseRuntimeMetricsLifecycle();

    expect(disabled.enabled).toBe(false);
    expect(disabled.dry_run_only).toBe(true);
    expect(disabled.no_audio_playback).toBe(true);
    expect(disabled.runtime_effect).toBe(false);
    expect(disabled.playback_started).toBe(false);
    expect(disabled.client_event_emitted).toBe(false);
    expect(listMicroResponseMetricsSessions(disabled)).toEqual([]);
    expect(createEmptyMicroResponseMetricsLifecycleSnapshot(disabled)).toMatchObject({
      snapshot_type: "micro_response_runtime_metrics_lifecycle_snapshot",
      enabled: false,
      session_count: 0,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
    });
  });

  it("does not create or record when disabled unless explicitly overridden", () => {
    const disabled = createMicroResponseRuntimeMetricsLifecycle();
    const getResult = getMicroResponseMetricsCollectorForSession(disabled, "s-disabled");
    const recordResult = recordMicroResponseDryRunTraceForSession(
      disabled,
      "s-disabled",
      traceSummary(),
      { updated_at: UPDATED_AT },
    );

    expect(getResult.ok).toBe(false);
    expect(getResult.status).toBe("disabled");
    expect(getResult.value).toBeNull();
    expect(recordResult.ok).toBe(false);
    expect(recordResult.status).toBe("disabled");
    expect(recordResult.value.dry_run_total).toBe(0);
    expect(listMicroResponseMetricsSessions(disabled)).toEqual([]);

    const override = recordMicroResponseDryRunTraceForSession(
      disabled,
      "s-disabled",
      traceSummary(),
      { allow_disabled: true, updated_at: UPDATED_AT },
    );
    expect(override.ok).toBe(true);
    expect(override.status).toBe("recorded");
    expect(override.value.dry_run_total).toBe(1);
  });

  it("creates independent collectors per session", () => {
    const subject = lifecycle();
    const first = getMicroResponseMetricsCollectorForSession(subject, "s-one");
    const second = getMicroResponseMetricsCollectorForSession(subject, "s-two");

    expect(first.ok).toBe(true);
    expect(first.status).toBe("created");
    expect(second.ok).toBe(true);
    expect(second.status).toBe("created");
    expect(first.value).not.toBe(second.value);
    expect(listMicroResponseMetricsSessions(subject)).toEqual(["s-one", "s-two"]);
    expect(getExistingMicroResponseMetricsCollectorForSession(subject, "missing")).toBeNull();
  });

  it("records a redaction-safe trace summary and exports runtime_export for that session", () => {
    const subject = lifecycle();
    const recorded = recordMicroResponseDryRunTraceForSession(
      subject,
      "s-one",
      traceSummary(),
      { updated_at: UPDATED_AT },
    );
    const exported = exportMicroResponseMetricsSummaryForSession(
      subject,
      "s-one",
      { updated_at: UPDATED_AT },
    );

    expect(recorded.ok).toBe(true);
    expect(recorded.status).toBe("recorded");
    expect(recorded.value.trace_count).toBe(1);
    expect(recorded.value.would_allow_count).toBe(1);
    expectRuntimeExportSafe(recorded.value);
    expect(exported.ok).toBe(true);
    expect(exported.status).toBe("exported");
    expect(exported.value.trace_count).toBe(1);
    expectRuntimeExportSafe(exported.value);
  });

  it("exports a safe empty runtime_export when the session has no collector", () => {
    const exported = exportMicroResponseMetricsSummaryForSession(
      lifecycle(),
      "missing",
      { updated_at: UPDATED_AT },
    );

    expect(exported.ok).toBe(true);
    expect(exported.status).toBe("absent");
    expect(exported.value.trace_count).toBe(0);
    expect(exported.value.dry_run_total).toBe(0);
    expectRuntimeExportSafe(exported.value);
  });

  it("keeps session metrics isolated across reset and dispose", () => {
    const subject = lifecycle();
    recordMicroResponseDryRunTraceForSession(subject, "s-one", traceSummary(), { updated_at: UPDATED_AT });
    recordMicroResponseDryRunTraceForSession(subject, "s-two", traceSummary({
      final_action: "would_suppress",
      main_blocking_reason: "user_speaking_suppressed",
      selected_asset_id: null,
      key_telemetry_labels: ["internal_evidence_only", "user_speaking"],
    }), { updated_at: UPDATED_AT });

    const reset = resetMicroResponseMetricsForSession(subject, "s-one", { updated_at: UPDATED_AT });
    const firstExport = exportMicroResponseMetricsSummaryForSession(subject, "s-one", { updated_at: UPDATED_AT });
    const secondExport = exportMicroResponseMetricsSummaryForSession(subject, "s-two", { updated_at: UPDATED_AT });

    expect(reset.ok).toBe(true);
    expect(reset.status).toBe("reset");
    expect(firstExport.value.dry_run_total).toBe(0);
    expect(secondExport.value.dry_run_total).toBe(1);
    expect(secondExport.value.would_suppress_count).toBe(1);

    const disposed = disposeMicroResponseMetricsForSession(subject, "s-two", { updated_at: UPDATED_AT });
    expect(disposed.ok).toBe(true);
    expect(disposed.status).toBe("disposed");
    expect(disposed.value).toBe(true);
    expect(listMicroResponseMetricsSessions(subject)).toEqual(["s-one"]);
  });

  it("returns ids only when listing sessions and keeps lifecycle snapshot redaction-safe", () => {
    const subject = lifecycle();
    recordMicroResponseDryRunTraceForSession(subject, "session-alpha", traceSummary(), { updated_at: UPDATED_AT });
    const snapshot = createEmptyMicroResponseMetricsLifecycleSnapshot(subject);
    const serialized = JSON.stringify(snapshot);

    expect(listMicroResponseMetricsSessions(subject)).toEqual(["session-alpha"]);
    expect(snapshot.session_count).toBe(1);
    expect(snapshot.sessions).toEqual([
      {
        session_id: "session-alpha",
        trace_count: 1,
        redaction_status: "summary_only",
        validation_ok: true,
      },
    ]);
    expect(snapshot.validation.ok).toBe(true);
    expect(serialized).not.toContain("raw_transcript");
    expect(serialized).not.toContain("raw_audio");
    expect(serialized).not.toContain("/data/joi-voice-lab");
  });

  it("counts invalid trace summaries safely without implying playback", () => {
    const subject = lifecycle();
    const invalid = recordMicroResponseDryRunTraceForSession(
      subject,
      "s-invalid",
      {
        ...traceSummary(),
        playback_started: true,
      } as MicroResponseDryRunTraceSummary,
      { updated_at: UPDATED_AT },
    );

    expect(invalid.ok).toBe(false);
    expect(invalid.status).toBe("recorded_with_validation_error");
    expect(invalid.value.playback_started).toBe(false);
    expect(invalid.value.playback_started_count).toBe(1);
    expect(validateMicroResponseRuntimeTraceSummary(invalid.value).ok).toBe(false);
    const validation = validateMicroResponseMetricsCollectorForSession(subject, "s-invalid");
    expect(validation.ok).toBe(false);
    expect(validation.errors.map((error) => error.code)).toContain(
      "E_RUNTIME_SIDE_EFFECT_COUNTER_NOT_ZERO",
    );
  });

  it("rejects invalid session ids without creating collectors", () => {
    const subject = lifecycle();
    const rejected = getMicroResponseMetricsCollectorForSession(subject, "");
    const exported = exportMicroResponseMetricsSummaryForSession(subject, "", { updated_at: UPDATED_AT });

    expect(rejected.ok).toBe(false);
    expect(rejected.status).toBe("rejected");
    expect(rejected.validation.errors.map((error) => error.code)).toContain("E_SESSION_ID_REQUIRED");
    expect(exported.ok).toBe(false);
    expect(exported.status).toBe("rejected");
    expect(listMicroResponseMetricsSessions(subject)).toEqual([]);
  });

  it("enforces a max-session bound without deleting existing sessions", () => {
    const subject = createMicroResponseRuntimeMetricsLifecycle({ enabled: true, max_sessions: 1 });
    const first = getMicroResponseMetricsCollectorForSession(subject, "s-one");
    const second = getMicroResponseMetricsCollectorForSession(subject, "s-two");

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    expect(second.status).toBe("rejected");
    expect(second.validation.errors.map((error) => error.code)).toContain("E_MAX_SESSIONS_EXCEEDED");
    expect(listMicroResponseMetricsSessions(subject)).toEqual(["s-one"]);
  });

  it("can feed a manually exported summary to the 09C precomputed wiring helper without auto-wiring", () => {
    const subject = lifecycle();
    const exported = recordMicroResponseDryRunTraceForSession(
      subject,
      "s-snapshot",
      traceSummary(),
      { updated_at: UPDATED_AT },
    );
    const payload = createDebugSnapshotPayload(new SessionManager().snapshot("s-snapshot"));
    const attached = attachPrecomputedMicroResponseSummaryToSnapshotPayload(payload, exported.value);

    expect(exported.ok).toBe(true);
    expect(attached.ok).toBe(true);
    expect(attached.status).toBe("attached");
    expect(payload).not.toHaveProperty("diagnostics");
    expect(attached.value.diagnostics?.micro_response).toMatchObject({
      source: "runtime_export",
      dry_run_only: true,
      no_audio_playback: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
    });
  });

  it("contains no scheduler/provider/mixer/no-self-trigger/network/audio/runtime wiring", () => {
    const body = readFileSync("src/voice/microResponseRuntimeMetricsLifecycle.ts", "utf8");

    expect(body).not.toContain("microResponseDryRunScheduler");
    expect(body).not.toContain("microResponseProvider");
    expect(body).not.toContain("microResponseMixerPolicy");
    expect(body).not.toContain("noSelfTriggerPolicy");
    expect(body).not.toContain("CosyVoiceTtsProvider");
    expect(body).not.toContain("fetch(");
    expect(body).not.toContain("WebSocket");
    expect(body).not.toContain("Audio(");
    expect(body).not.toContain("createElement(\"audio\"");
    expect(body).not.toContain("/data/joi-voice-lab");
  });

  it("does not modify endpoint, WebSocket, provider-interface, public, or debug-snapshot surfaces", () => {
    const types = readFileSync("src/types.ts", "utf8");
    const protocol = readFileSync("src/websocket/protocol.ts", "utf8");
    const providerInterfaces = readFileSync("src/providers/interfaces.ts", "utf8");
    const debugHtml = readFileSync("public/debug.html", "utf8");
    const orchestrator = readFileSync("src/orchestrator/duplexOrchestrator.ts", "utf8");

    expect(types).not.toContain("micro_response_runtime_metrics");
    expect(types).not.toContain("runtime_metrics_lifecycle");
    expect(protocol).not.toContain("micro_response_runtime_metrics");
    expect(providerInterfaces).not.toContain("MicroResponseRuntimeMetrics");
    expect(debugHtml).not.toContain("Micro-response runtime metrics lifecycle");
    expect(orchestrator).not.toContain("createMicroResponseRuntimeMetricsLifecycle");
    expect(orchestrator).not.toContain("recordMicroResponseDryRunTraceForSession");
  });
});
