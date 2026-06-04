import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import type {
  MicroResponseDryRunEvidenceTrace,
  MicroResponseDryRunTraceSummary,
} from "../../src/voice/microResponseDryRunEvidenceTrace.js";
import {
  createMicroResponseRuntimeMetricsLifecycle,
  disposeMicroResponseMetricsForSession,
  exportMicroResponseMetricsSummaryForSession,
  getExistingMicroResponseMetricsCollectorForSession,
  listMicroResponseMetricsSessions,
  resetMicroResponseMetricsForSession,
} from "../../src/voice/microResponseRuntimeMetricsLifecycle.js";
import { validateMicroResponseRuntimeTraceSummary } from "../../src/voice/microResponseRuntimeTraceSummaryExporter.js";
import {
  createMicroResponseRuntimeMetricsInstrumentationNoopResult,
  isMicroResponseRuntimeMetricsInstrumentationEnabled,
  MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_VERSION,
  recordExistingMicroResponseDryRunTraceForSession,
  recordMicroResponseDryRunEvidenceForSession,
  recordMicroResponseTraceSummaryForSession,
  resolveMicroResponseRuntimeMetricsInstrumentationGate,
  validateMicroResponseRuntimeMetricsInstrumentationInput,
} from "../../src/voice/microResponseRuntimeMetricsInstrumentation.js";

const UPDATED_AT = "2026-06-04T00:00:00.000Z";
const ENABLED_ENV = {
  [MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE]: "true",
};

function lifecycle(enabled = true) {
  return createMicroResponseRuntimeMetricsLifecycle({
    enabled,
    source_label: "09G record-only instrumentation test lifecycle",
    now: () => UPDATED_AT,
  });
}

function traceSummary(
  overrides: Partial<MicroResponseDryRunTraceSummary> = {},
): MicroResponseDryRunTraceSummary {
  return {
    final_action: "would_allow",
    selected_asset_id: "08c_r2_ack_zh_soft_001.wav",
    selected_text_label: "ack_safe_label",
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

function safeEvidenceTrace(
  overrides: Partial<MicroResponseDryRunEvidenceTrace> = {},
): MicroResponseDryRunEvidenceTrace {
  return {
    version: "micro-response-dry-run-evidence-trace-v1",
    trace_type: "micro_response_dry_run_evidence",
    source: "micro_response_dry_run_scheduler",
    trace_id: "micro_response_dry_run:would_allow:dry_run_allowed:08c_r2_ack_zh_soft_001.wav",
    context_summary: {
      opportunity_detected: true,
      requested_category: "acknowledgement",
      duplex_state: "idle",
      sensitive_context_omitted: true,
    },
    outcome: {
      final_action: "would_allow",
      reason: "dry_run_allowed",
      selected_asset_id: "08c_r2_ack_zh_soft_001.wav",
      selected_registry_id: "ack.zh.soft.001",
      selected_text_label: "ack_safe_label",
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
    },
    steps: [
      {
        step_id: "01_opportunity",
        step_kind: "opportunity_detected",
        status: "passed",
        reason: "opportunity_available",
        input_summary: { opportunity_detected: true, dry_run_enabled: true },
        output_summary: { requested_category: "acknowledgement" },
        telemetry_labels: ["stage:opportunity", "status:passed"],
      },
      {
        step_id: "02_provider",
        step_kind: "provider_candidate_selected",
        status: "passed",
        reason: "selected_default_safe_candidate",
        input_summary: { requested_category: "acknowledgement" },
        output_summary: {
          selected: true,
          asset_id: "08c_r2_ack_zh_soft_001.wav",
          registry_id: "ack.zh.soft.001",
          category: "acknowledgement",
          text_label: "ack_safe_label",
          duration_ms: 300,
          self_echo_risk: "low",
          vad_risk: "low",
          runtime_side_effect: false,
        },
        telemetry_labels: ["stage:provider", "reason:selected"],
      },
      {
        step_id: "03_mixer",
        step_kind: "mixer_allowed",
        status: "passed",
        reason: "mixer_safe",
        input_summary: { selected_asset_id: "08c_r2_ack_zh_soft_001.wav" },
        output_summary: { action: "allow", safe_to_play_now: true, runtime_enabled_remains_false: true },
        telemetry_labels: ["stage:mixer", "action:allow"],
      },
      {
        step_id: "04_no_self_trigger",
        step_kind: "no_self_trigger_allowed",
        status: "passed",
        reason: "no_self_echo_risk",
        input_summary: { candidate_transcript_hash: null, candidate_transcript_length: 0 },
        output_summary: { action: "allow" },
        telemetry_labels: ["stage:no_self_trigger", "action:allow"],
      },
      {
        step_id: "05_final",
        step_kind: "final_would_allow",
        status: "passed",
        reason: "dry_run_allowed",
        input_summary: { selected_asset_id: "08c_r2_ack_zh_soft_001.wav" },
        output_summary: { final_action: "would_allow" },
        telemetry_labels: ["stage:final", "final_action:would_allow"],
      },
    ],
    telemetry_labels: [
      "internal_evidence_only",
      "runtime_effect:false",
      "playback_started:false",
      "client_event_emitted:false",
    ],
    redaction: {
      redacted: true,
      strategy: "metadata_allowlist_and_sensitive_field_omission",
      text_policy: "short_micro_response_text_label_only",
      sensitive_context_omitted: true,
      audio_payload_omitted: true,
      opc_local_paths_omitted: true,
      retained_fields: ["final_action", "selected_asset_id", "selected_text_label", "telemetry_labels"],
      removed_fields: [],
      notes: ["synthetic unit fixture only"],
    },
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    ...overrides,
  };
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

function unsafeOpcPath(): string {
  return ["/data", "joi-voice-lab", "assets", "micro-response", "unsafe.wav"].join("/");
}

describe("microResponseRuntimeMetricsInstrumentation", () => {
  it("keeps the instrumentation gate disabled by default and enabled only by literal true", () => {
    expect(MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_VERSION).toBe(
      "micro-response-runtime-metrics-instrumentation-v1",
    );
    expect(MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE).toBe(
      "JOI_MICRO_RESPONSE_RUNTIME_METRICS_ENABLED",
    );
    expect(isMicroResponseRuntimeMetricsInstrumentationEnabled()).toBe(false);
    expect(isMicroResponseRuntimeMetricsInstrumentationEnabled(ENABLED_ENV)).toBe(true);
    for (const value of ["TRUE", "True", "1", "yes", "false", ""]) {
      expect(isMicroResponseRuntimeMetricsInstrumentationEnabled({
        [MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE]: value,
      })).toBe(false);
    }
    expect(resolveMicroResponseRuntimeMetricsInstrumentationGate(ENABLED_ENV)).toEqual({
      env_var: MICRO_RESPONSE_RUNTIME_METRICS_INSTRUMENTATION_ENV_GATE,
      enabled: true,
    });
  });

  it("returns an explicit no-op result without implying playback or client events", () => {
    const noop = createMicroResponseRuntimeMetricsInstrumentationNoopResult("gate_disabled", "s-noop");

    expect(noop).toMatchObject({
      instrumentation_type: "micro_response_runtime_metrics_record_only_instrumentation",
      dry_run_only: true,
      record_only: true,
      no_audio_playback: true,
      observer_safe: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      recorded: false,
      status: "gate_disabled",
      session_id: "s-noop",
      summary: null,
    });
  });

  it("does not create a collector or write metrics while the instrumentation gate is disabled", () => {
    const subject = lifecycle(true);
    const recorded = recordExistingMicroResponseDryRunTraceForSession(
      subject,
      "s-disabled",
      traceSummary(),
      { updated_at: UPDATED_AT },
    );

    expect(recorded.status).toBe("gate_disabled");
    expect(recorded.recorded).toBe(false);
    expect(recorded.summary).toBeNull();
    expect(listMicroResponseMetricsSessions(subject)).toEqual([]);
    expect(getExistingMicroResponseMetricsCollectorForSession(subject, "s-disabled")).toBeNull();
  });

  it("records a validated trace summary when both instrumentation and lifecycle are enabled", () => {
    const subject = lifecycle(true);
    const recorded = recordMicroResponseTraceSummaryForSession(
      subject,
      "s-recorded",
      traceSummary(),
      { envLike: ENABLED_ENV, updated_at: UPDATED_AT },
    );
    const exported = exportMicroResponseMetricsSummaryForSession(
      subject,
      "s-recorded",
      { updated_at: UPDATED_AT },
    );

    expect(recorded.status).toBe("recorded");
    expect(recorded.recorded).toBe(true);
    expect(recorded.summary?.trace_count).toBe(1);
    expect(recorded.summary?.would_allow_count).toBe(1);
    expectRuntimeExportSafe(recorded.summary);
    expect(exported.status).toBe("exported");
    expect(exported.value.trace_count).toBe(1);
    expectRuntimeExportSafe(exported.value);
  });

  it("records an already-created evidence trace without creating a dry-run decision", () => {
    const subject = lifecycle(true);
    const recorded = recordMicroResponseDryRunEvidenceForSession(
      subject,
      "s-evidence",
      safeEvidenceTrace(),
      { envLike: ENABLED_ENV, updated_at: UPDATED_AT },
    );

    expect(recorded.status).toBe("recorded");
    expect(recorded.summary?.trace_count).toBe(1);
    expect(recorded.summary?.selected_category_breakdown.acknowledgement).toBe(1);
    expectRuntimeExportSafe(recorded.summary);
  });

  it("does not bypass a disabled lifecycle unless the explicit test override is used", () => {
    const disabledLifecycle = lifecycle(false);
    const rejected = recordMicroResponseTraceSummaryForSession(
      disabledLifecycle,
      "s-lifecycle-disabled",
      traceSummary(),
      { envLike: ENABLED_ENV, updated_at: UPDATED_AT },
    );

    expect(rejected.status).toBe("lifecycle_disabled");
    expect(rejected.recorded).toBe(false);
    expect(listMicroResponseMetricsSessions(disabledLifecycle)).toEqual([]);

    const override = recordMicroResponseTraceSummaryForSession(
      disabledLifecycle,
      "s-lifecycle-disabled",
      traceSummary(),
      { allow_disabled_for_test: true, updated_at: UPDATED_AT },
    );
    expect(override.status).toBe("recorded");
    expect(override.summary?.trace_count).toBe(1);
  });

  it("rejects unsafe summaries before they can create collector state", () => {
    const unsafeInputs: readonly unknown[] = [
      { ...traceSummary(), raw_transcript: "unsafe transcript" },
      { ...traceSummary(), raw_user_text: "user private text" },
      { ...traceSummary(), audio_base64: "abc123" },
      { ...traceSummary(), audio_path: unsafeOpcPath() },
      { ...traceSummary(), prompt_wav: "prompt.wav" },
      { ...traceSummary(), reference_audio: "reference.wav" },
      { ...traceSummary(), runtime_effect: true },
      { ...traceSummary(), playback_started: true },
      { ...traceSummary(), client_event_emitted: true },
      { ...traceSummary(), selected_text_label: "x".repeat(64) },
      { ...traceSummary(), redacted: false },
    ];

    for (const [index, unsafeInput] of unsafeInputs.entries()) {
      const subject = lifecycle(true);
      const inputValidation = validateMicroResponseRuntimeMetricsInstrumentationInput(unsafeInput);
      const recorded = recordExistingMicroResponseDryRunTraceForSession(
        subject,
        `s-invalid-${index}`,
        unsafeInput as MicroResponseDryRunTraceSummary,
        { envLike: ENABLED_ENV, updated_at: UPDATED_AT },
      );

      expect(inputValidation.ok).toBe(false);
      expect(recorded.status).toBe("invalid_input");
      expect(recorded.recorded).toBe(false);
      expect(recorded.summary).toBeNull();
      expect(listMicroResponseMetricsSessions(subject)).toEqual([]);
    }
  });

  it("rejects unsafe evidence traces before lifecycle recording", () => {
    const subject = lifecycle(true);
    const unsafe = safeEvidenceTrace({
      context_summary: {
        ...safeEvidenceTrace().context_summary,
        raw_user_text: "这是一段不应该进入运行期指标插桩的原始用户文本。",
        local_audio_path: unsafeOpcPath(),
      },
    });

    const validation = validateMicroResponseRuntimeMetricsInstrumentationInput(unsafe);
    const recorded = recordMicroResponseDryRunEvidenceForSession(
      subject,
      "s-unsafe-evidence",
      unsafe,
      { envLike: ENABLED_ENV, updated_at: UPDATED_AT },
    );

    expect(validation.ok).toBe(false);
    expect(validation.errors.map((item) => item.code)).toEqual(
      expect.arrayContaining(["E_FORBIDDEN_FIELD_PRESENT", "E_OPC_LOCAL_PATH_PRESENT"]),
    );
    expect(recorded.status).toBe("invalid_input");
    expect(listMicroResponseMetricsSessions(subject)).toEqual([]);
  });

  it("keeps record-only session metrics compatible with reset and dispose lifecycle APIs", () => {
    const subject = lifecycle(true);
    recordMicroResponseTraceSummaryForSession(
      subject,
      "s-one",
      traceSummary(),
      { envLike: ENABLED_ENV, updated_at: UPDATED_AT },
    );
    recordMicroResponseTraceSummaryForSession(
      subject,
      "s-two",
      traceSummary({ final_action: "would_suppress", main_blocking_reason: "user_speaking_suppressed" }),
      { envLike: ENABLED_ENV, updated_at: UPDATED_AT },
    );

    expect(listMicroResponseMetricsSessions(subject)).toEqual(["s-one", "s-two"]);

    const reset = resetMicroResponseMetricsForSession(subject, "s-one", { updated_at: UPDATED_AT });
    expect(reset.status).toBe("reset");
    expect(reset.value.trace_count).toBe(0);

    const stillThere = exportMicroResponseMetricsSummaryForSession(subject, "s-two", { updated_at: UPDATED_AT });
    expect(stillThere.value.trace_count).toBe(1);
    expect(stillThere.value.would_suppress_count).toBe(1);

    const disposed = disposeMicroResponseMetricsForSession(subject, "s-two", { updated_at: UPDATED_AT });
    expect(disposed.status).toBe("disposed");
    expect(listMicroResponseMetricsSessions(subject)).toEqual(["s-one"]);
  });

  it("keeps the implementation free of runtime, provider, endpoint, and audio wiring", () => {
    const body = readFileSync(
      resolve(process.cwd(), "src/voice/microResponseRuntimeMetricsInstrumentation.ts"),
      "utf8",
    );

    expect(body).not.toMatch(/microResponseDryRunScheduler|MicroResponseProvider|microResponseProvider/);
    expect(body).not.toMatch(/MixerPolicy|mixerPolicy|NoSelfTriggerPolicy|noSelfTriggerPolicy/);
    expect(body).not.toMatch(/DryRunScheduler|CosyVoiceTtsProvider|DuplexOrchestrator/);
    expect(body).not.toMatch(/fetch\s*\(|WebSocket|ServerMessage|ClientMessage/);
    expect(body).not.toMatch(/new Audio|Audio\s*\(|play\s*\(/);
    expect(body).not.toMatch(/debug_snapshot|debugSnapshot|diagnostics/);
    expect(body).not.toContain(unsafeOpcPath());
  });
});
