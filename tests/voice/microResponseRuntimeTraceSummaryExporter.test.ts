import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { createMicroResponseProviderFromRegistryObject } from "../../src/voice/microResponseProvider.js";
import {
  evaluateMicroResponseDryRunSchedule,
} from "../../src/voice/microResponseDryRunScheduler.js";
import type {
  MicroResponseDryRunScheduleContext,
} from "../../src/voice/microResponseDryRunScheduler.js";
import {
  buildMicroResponseDryRunEvidenceTrace,
} from "../../src/voice/microResponseDryRunEvidenceTrace.js";
import type { MicroResponseDryRunEvidenceTrace } from "../../src/voice/microResponseDryRunEvidenceTrace.js";
import {
  createMicroResponseTraceMetricsCollector,
  recordMicroResponseDryRunTrace,
  summarizeMicroResponseDryRunMetrics,
} from "../../src/voice/microResponseTraceMetricsCollector.js";
import type {
  MicroResponseTraceMetricsCollector,
  MicroResponseTraceMetricsSummary,
} from "../../src/voice/microResponseTraceMetricsCollector.js";
import type { InputSignalTrace } from "../../src/voice/noSelfTriggerPolicy.js";
import {
  createEmptyMicroResponseRuntimeTraceSummary,
  createMicroResponseRuntimeTraceSummaryExporter,
  exportMicroResponseRuntimeTraceSummary,
  formatMicroResponseRuntimeTraceSummaryForDebug,
  validateMicroResponseRuntimeTraceSummary,
} from "../../src/voice/microResponseRuntimeTraceSummaryExporter.js";
import type { MicroResponseRuntimeTraceSummaryExport } from "../../src/voice/microResponseRuntimeTraceSummaryExporter.js";

function registryObject(): unknown {
  return JSON.parse(readFileSync(resolve(process.cwd(), "Docs/Voice_Assets/micro_response_asset_registry.v0.json"), "utf8"));
}

function provider() {
  return createMicroResponseProviderFromRegistryObject(registryObject());
}

const lowRiskInput: InputSignalTrace = {
  event_time_ms: 2000,
  signal_kind: "vad",
  candidate_transcript_hash: null,
  candidate_transcript_length: 0,
  user_speaking_confidence: 0,
};

function baseContext(overrides: Partial<MicroResponseDryRunScheduleContext> = {}): MicroResponseDryRunScheduleContext {
  return {
    opportunity_detected: true,
    requested_category: "acknowledgement",
    duplex_state: "idle",
    user_speaking: false,
    main_voice_state: "idle",
    playback_active: false,
    interruption_candidate: false,
    recent_micro_response_ids: [],
    recent_output_trace: null,
    candidate_input_event: lowRiskInput,
    micro_response_provider: provider(),
    safety_mode: "normal",
    dry_run_enabled: true,
    ...overrides,
  };
}

function traceFor(overrides: Partial<MicroResponseDryRunScheduleContext> = {}): MicroResponseDryRunEvidenceTrace {
  const context = baseContext(overrides);
  return buildMicroResponseDryRunEvidenceTrace(evaluateMicroResponseDryRunSchedule(context), context);
}

function validMetricsSummary(): MicroResponseTraceMetricsSummary {
  const collector = createMicroResponseTraceMetricsCollector();
  recordMicroResponseDryRunTrace(collector, traceFor());
  recordMicroResponseDryRunTrace(collector, traceFor({ user_speaking: true }));
  return summarizeMicroResponseDryRunMetrics(collector);
}

function exportFromMetrics(metrics = validMetricsSummary()): MicroResponseRuntimeTraceSummaryExport {
  return exportMicroResponseRuntimeTraceSummary(metrics, { updated_at: "2026-06-04T00:00:00.000Z" });
}

function withCounter(
  summary: MicroResponseRuntimeTraceSummaryExport,
  key: "runtime_effect_count" | "playback_started_count" | "client_event_emitted_count",
  value: number,
): MicroResponseRuntimeTraceSummaryExport {
  return {
    ...summary,
    [key]: value,
    counters: {
      ...summary.counters,
      [key]: value,
    },
  };
}

function expectDryRunOnly(summary: MicroResponseRuntimeTraceSummaryExport) {
  expect(summary.source).toBe("runtime_export");
  expect(summary.dry_run_only).toBe(true);
  expect(summary.no_audio_playback).toBe(true);
  expect(summary.observer_safe).toBe(true);
  expect(summary.runtime_effect).toBe(false);
  expect(summary.playback_started).toBe(false);
  expect(summary.client_event_emitted).toBe(false);
  expect(summary.runtime_effect_count).toBe(0);
  expect(summary.playback_started_count).toBe(0);
  expect(summary.client_event_emitted_count).toBe(0);
}

describe("microResponseRuntimeTraceSummaryExporter", () => {
  it("exports an empty runtime summary safely", () => {
    const summary = createEmptyMicroResponseRuntimeTraceSummary({ updated_at: "2026-06-04T00:00:00.000Z" });

    expect(summary.trace_count).toBe(0);
    expect(summary.dry_run_total).toBe(0);
    expect(summary.counters.dry_run_total).toBe(0);
    expect(summary.reason_breakdown).toEqual({});
    expectDryRunOnly(summary);
    expect(validateMicroResponseRuntimeTraceSummary(summary).ok).toBe(true);
  });

  it("exports from a valid 08Q metrics summary", () => {
    const metrics = validMetricsSummary();
    const summary = exportFromMetrics(metrics);

    expect(summary.trace_count).toBe(2);
    expect(summary.dry_run_total).toBe(2);
    expect(summary.would_allow_count).toBe(1);
    expect(summary.would_suppress_count).toBe(1);
    expect(summary.reason_breakdown.dry_run_allowed).toBe(1);
    expect(summary.reason_breakdown.user_speaking_suppressed).toBe(1);
    expect(summary.telemetry_label_breakdown.internal_evidence_only).toBe(2);
    expect(summary.validation.ok).toBe(true);
    expectDryRunOnly(summary);
  });

  it("exports from a collector instance without resetting it", () => {
    const collector = createMicroResponseTraceMetricsCollector();
    recordMicroResponseDryRunTrace(collector, traceFor());
    const beforeRecords = collector.records.length;
    const summary = exportMicroResponseRuntimeTraceSummary(collector, { updated_at: "2026-06-04T00:00:00.000Z" });

    expect(summary.trace_count).toBe(1);
    expect(summary.would_allow_count).toBe(1);
    expect(collector.records).toHaveLength(beforeRecords);
    expect(validateMicroResponseRuntimeTraceSummary(summary).ok).toBe(true);
  });

  it("keeps runtime export source distinct from fixture source", () => {
    const summary = exportFromMetrics();
    const serialized = JSON.stringify(summary);

    expect(summary.source).toBe("runtime_export");
    expect(summary.source_label).toBe("Runtime export");
    expect(serialized).toContain("source: runtime_export");
    expect(serialized).not.toContain('"source":"fixture"');
    expect(serialized).not.toContain("fixture_only");
  });

  it("creates an exporter object with the required internal-only API", () => {
    const exporter = createMicroResponseRuntimeTraceSummaryExporter({ updated_at: "2026-06-04T00:00:00.000Z" });
    const summary = exporter.exportSummary(validMetricsSummary());
    const formatted = exporter.formatForDebug(summary);

    expect(exporter.source).toBe("runtime_export");
    expect(exporter.createEmptySummary().source).toBe("runtime_export");
    expect(exporter.validate(summary).ok).toBe(true);
    expect(formatted.display_labels).toContain("Dry-run only");
  });

  it("validation fails when runtime_effect_count is non-zero", () => {
    const invalid = withCounter(exportFromMetrics(), "runtime_effect_count", 1);
    const validation = validateMicroResponseRuntimeTraceSummary(invalid);
    const formatted = formatMicroResponseRuntimeTraceSummaryForDebug(invalid);

    expect(validation.ok).toBe(false);
    expect(validation.errors.map((error) => error.code)).toContain("E_RUNTIME_SIDE_EFFECT_COUNTER_NOT_ZERO");
    expect(formatted.validation.ok).toBe(false);
    expect(formatted.safety_warning).toContain("Dry-run only validation warning");
    expect(formatted.runtime_effect).toBe(false);
  });

  it("validation fails when playback_started_count is non-zero", () => {
    const validation = validateMicroResponseRuntimeTraceSummary(withCounter(exportFromMetrics(), "playback_started_count", 1));

    expect(validation.ok).toBe(false);
    expect(validation.errors.map((error) => error.code)).toContain("E_RUNTIME_SIDE_EFFECT_COUNTER_NOT_ZERO");
  });

  it("validation fails when client_event_emitted_count is non-zero", () => {
    const validation = validateMicroResponseRuntimeTraceSummary(withCounter(exportFromMetrics(), "client_event_emitted_count", 1));

    expect(validation.ok).toBe(false);
    expect(validation.errors.map((error) => error.code)).toContain("E_RUNTIME_SIDE_EFFECT_COUNTER_NOT_ZERO");
  });

  it("validation rejects raw transcript fields", () => {
    const validation = validateMicroResponseRuntimeTraceSummary({
      ...exportFromMetrics(),
      raw_transcript: "unsafe transcript",
    });

    expect(validation.ok).toBe(false);
    expect(validation.errors.map((error) => error.code)).toContain("E_FORBIDDEN_FIELD_PRESENT");
  });

  it("validation rejects audio payload fields", () => {
    const validation = validateMicroResponseRuntimeTraceSummary({
      ...exportFromMetrics(),
      audio_base64: "abc123",
    });

    expect(validation.ok).toBe(false);
    expect(validation.errors.map((error) => error.code)).toContain("E_FORBIDDEN_FIELD_PRESENT");
  });

  it("validation rejects OPC-local paths", () => {
    const validation = validateMicroResponseRuntimeTraceSummary({
      ...exportFromMetrics(),
      selected_asset_id_breakdown: {
        "/data/joi-voice-lab/assets/micro-response/unsafe.wav": 1,
      },
    });

    expect(validation.ok).toBe(false);
    expect(validation.errors.map((error) => error.code)).toContain("E_OPC_LOCAL_PATH_PRESENT");
  });

  it("validation rejects reference audio and prompt_wav references", () => {
    const validation = validateMicroResponseRuntimeTraceSummary({
      ...exportFromMetrics(),
      prompt_wav: "reference_audio.wav",
    });

    expect(validation.ok).toBe(false);
    expect(validation.errors.map((error) => error.code)).toContain("E_FORBIDDEN_FIELD_PRESENT");
  });

  it("formatter output is debug-safe and contains required dry-run labels", () => {
    const formatted = formatMicroResponseRuntimeTraceSummaryForDebug(exportFromMetrics());
    const serialized = JSON.stringify(formatted);

    expect(serialized).toContain("Dry-run only");
    expect(serialized).toContain("No audio playback");
    expect(serialized).toContain("Runtime effect: false");
    expect(serialized).toContain("Client event emitted: false");
    expect(serialized).toContain("source: runtime_export");
    expect(serialized).not.toContain("raw_transcript");
    expect(serialized).not.toContain("raw_user_text");
    expect(serialized).not.toContain("raw_audio");
    expect(serialized).not.toContain("audio_base64");
    expect(serialized).not.toContain("/data/joi-voice-lab/");
    expect(serialized).not.toMatch(/played|spoken|sent to client|user heard|triggered audio/i);
  });

  it("formatter redacts unsafe labels instead of echoing them", () => {
    const unsafe = {
      ...exportFromMetrics(),
      source_label: "/data/joi-voice-lab/private",
      selected_asset_id_breakdown: {
        "/data/joi-voice-lab/private/audio.wav": 1,
      },
    };
    const formatted = formatMicroResponseRuntimeTraceSummaryForDebug(unsafe);
    const serialized = JSON.stringify(formatted);

    expect(serialized).toContain("[redacted]");
    expect(serialized).not.toContain("/data/joi-voice-lab/");
  });

  it("does not mutate an input metrics snapshot", () => {
    const metrics = validMetricsSummary();
    const before = JSON.stringify(metrics);

    exportMicroResponseRuntimeTraceSummary(metrics, { updated_at: "2026-06-04T00:00:00.000Z" });

    expect(JSON.stringify(metrics)).toBe(before);
  });

  it("passes warning rather than runtime mutation for action-total mismatch", () => {
    const summary = {
      ...exportFromMetrics(),
      final_action_breakdown: {
        would_allow: 1,
      },
    };
    const validation = validateMicroResponseRuntimeTraceSummary(summary);

    expect(validation.ok).toBe(true);
    expect(validation.warnings.map((warning) => warning.code)).toContain("W_ACTION_TOTAL_MISMATCH");
  });

  it("keeps output compatible with existing observer payload expectations where practical", () => {
    const summary = exportFromMetrics();

    expect(summary.debug_summary_type).toBe("micro_response_trace_metrics_debug_summary");
    expect(summary.counters.dry_run_total).toBe(summary.dry_run_total);
    expect(summary.validation).toEqual({ ok: true, error_count: 0, warning_count: 0 });
    expect(summary.source_label).toBe("Runtime export");
    expect(summary.redaction_status).toMatch(/redaction_safe|summary_only|validation_error/);
  });

  it("runs the internal registry -> provider -> scheduler -> evidence trace -> collector -> runtime export chain", () => {
    const context = baseContext({ requested_category: "acknowledgement" });
    const decision = evaluateMicroResponseDryRunSchedule(context);
    const trace = buildMicroResponseDryRunEvidenceTrace(decision, context);
    const collector: MicroResponseTraceMetricsCollector = createMicroResponseTraceMetricsCollector();
    const metrics = recordMicroResponseDryRunTrace(collector, trace);
    const summary = exportMicroResponseRuntimeTraceSummary(metrics, { updated_at: "2026-06-04T00:00:00.000Z" });
    const validation = validateMicroResponseRuntimeTraceSummary(summary);
    const formatted = formatMicroResponseRuntimeTraceSummaryForDebug(summary);

    expect(decision.final_action).toBe("would_allow");
    expect(summary.source).toBe("runtime_export");
    expect(summary.would_allow_count).toBe(1);
    expect(validation.ok).toBe(true);
    expect(formatted.validation.ok).toBe(true);
    expect(formatted.runtime_effect).toBe(false);
    expect(formatted.playback_started).toBe(false);
    expect(formatted.client_event_emitted).toBe(false);
    expect(JSON.stringify(formatted)).not.toContain(decision.provider_decision?.local_audio_path ?? "missing");
  });

  it("does not access OPC, network, audio, endpoint, or provider-interface surfaces", () => {
    const source = readFileSync(resolve(process.cwd(), "src/voice/microResponseRuntimeTraceSummaryExporter.ts"), "utf8");
    expect(source).not.toMatch(/from "node:fs"|readFile|writeFile|fetch\(|new Audio|Audio\(|streamSpeak|synthesize|CosyVoiceTtsProvider|111\.47\.157\.18|8891|8897/);
    expect(source).not.toContain("/data/joi-voice-lab/");
    expect(source).not.toContain("/api/micro-response");
  });

  it("does not change endpoint/schema/provider/client/debug console files", () => {
    const contractFiles = [
      "src/providers/interfaces.ts",
      "src/types.ts",
      "src/websocket/protocol.ts",
      "src/websocket/server.ts",
      "src/providers/cosyVoiceTtsProvider.ts",
      "public/debug.html",
      "public/debug-console-micro-response-summary-fixture-source.js",
      "public/debug-console-micro-response-trace-observer.js",
    ];
    for (const file of contractFiles) {
      const absolute = resolve(process.cwd(), file);
      if (!existsSync(absolute)) {
        continue;
      }
      const text = readFileSync(absolute, "utf8");
      expect(text).not.toContain("MicroResponseRuntimeTraceSummaryExporter");
      expect(text).not.toContain("micro_response_runtime_trace_summary_export");
      expect(text).not.toContain("/api/micro-response");
    }
  });
});
