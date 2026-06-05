import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { createDebugSnapshotPayload } from "../../src/debug/debugSnapshot.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { createMicroResponseRuntimeDryRunResultSink } from "../../src/voice/microResponseRuntimeDryRunResultSink.js";
import {
  createMicroResponseDebugSnapshotSinkSummaryDiagnostics,
  createMicroResponseDebugSnapshotSinkSummarySource,
  formatMicroResponseDebugSnapshotSinkSummary,
  isMicroResponseDebugTraceObserverEnabled,
  MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE,
  MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_SOURCE_VERSION,
  MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE,
  resolveMicroResponseDebugTraceObserverGate,
  validateMicroResponseDebugSnapshotSinkSummaryPayload,
} from "../../src/voice/microResponseDebugSnapshotSinkSummarySource.js";

const NOW = 1780622400000;
const ENABLED_ENV = { [MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE]: "true" } as const;

function readRepoFile(path: string): string {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

function safeResult(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    record_id: "result-safe-001",
    request_id: "request-safe-001",
    session_id: "session-safe-001",
    turn_id: "turn-safe-001",
    source: "runtime-auto-opportunity-dry-run",
    status: "dry_run_executed",
    final_action: "would_allow",
    reason: "safe_candidate_available",
    selected_asset_id: "asset_ack_safe_001",
    selected_category: "acknowledgement",
    selected_text_label: "acknowledgement label",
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
      trace_id: "trace-safe-001",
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

function unsafeOpcPath(): string {
  return ["/data", "joi-voice-lab", "assets", "micro-response", "unsafe.wav"].join("/");
}

describe("microResponseDebugSnapshotSinkSummarySource", () => {
  it("keeps the observer gate disabled by default and enabled only by literal true", () => {
    expect(MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_SOURCE_VERSION).toBe(
      "micro-response-debug-snapshot-sink-summary-source-v1",
    );
    expect(MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE).toBe(
      "micro_response_sink_summary",
    );
    expect(isMicroResponseDebugTraceObserverEnabled({})).toBe(false);
    expect(isMicroResponseDebugTraceObserverEnabled(ENABLED_ENV)).toBe(true);
    expect(resolveMicroResponseDebugTraceObserverGate(ENABLED_ENV)).toEqual({
      env_var: MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE,
      enabled: true,
    });
    for (const value of ["TRUE", "True", "1", "yes", "false", ""]) {
      expect(isMicroResponseDebugTraceObserverEnabled({
        [MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENV_GATE]: value,
      })).toBe(false);
    }
  });

  it("returns an explicit disabled summary without exposing records when the observer gate is off", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    sink.record(safeResult());

    const summary = formatMicroResponseDebugSnapshotSinkSummary({ sink, env: {} });

    expect(summary).toMatchObject({
      status: "observer_disabled",
      available: false,
      record_count: 0,
      raw_records_exposed: false,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      debug_snapshot_attached: false,
    });
    expect(JSON.stringify(summary)).not.toContain("result-safe-001");
    expect(JSON.stringify(summary)).not.toContain("session-safe-001");
  });

  it("returns a safe empty summary when the observer gate is enabled but no sink is supplied", () => {
    const summary = formatMicroResponseDebugSnapshotSinkSummary({ env: ENABLED_ENV });

    expect(summary).toMatchObject({
      status: "sink_absent",
      available: false,
      record_count: 0,
      max_records: 0,
      status_breakdown: {},
      final_action_breakdown: {},
      validation_error_count: 0,
    });
  });

  it("formats an existing sink into summary-only counts and status fields", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ maxRecords: 4, now: () => NOW });
    sink.record(safeResult({ status: "dry_run_executed", final_action: "would_allow" }));
    sink.record(safeResult({
      record_id: "result-safe-002",
      request_id: "request-safe-002",
      session_id: "session-safe-002",
      turn_id: "turn-safe-002",
      status: "blocked_by_gate",
      final_action: "would_suppress",
    }));

    const summary = formatMicroResponseDebugSnapshotSinkSummary({ sink, env: ENABLED_ENV });

    expect(summary).toMatchObject({
      status: "summary_available",
      available: true,
      record_count: 2,
      max_records: 4,
      latest_status: "blocked_by_gate",
      status_breakdown: {
        dry_run_executed: 1,
        blocked_by_gate: 1,
      },
      final_action_breakdown: {
        would_allow: 1,
        would_suppress: 1,
      },
      validation_error_count: 0,
      summary_only: true,
      raw_records_exposed: false,
    });
    expect(summary).not.toHaveProperty("latest_record_id");
  });

  it("does not expose raw records, transcript, audio, path, client/server/debug/session fields, or correlation ids", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    sink.record(safeResult({
      raw_transcript: "secret transcript",
      audio_path: unsafeOpcPath(),
      clientMessage: { type: "debug_snapshot" },
    }));
    sink.record(safeResult());

    const summary = formatMicroResponseDebugSnapshotSinkSummary({ sink, env: ENABLED_ENV });
    const serialized = JSON.stringify(summary);

    for (const forbidden of [
      "record_id",
      "latest_record_id",
      "request-safe-001",
      "session-safe-001",
      "turn-safe-001",
      "trace-safe-001",
      "asset_ack_safe_001",
      "acknowledgement label",
      "secret transcript",
      unsafeOpcPath(),
      "raw_transcript",
      "audio_path",
      "clientMessage",
      "serverMessage",
      "debugSnapshot",
      "sessionPayload",
    ]) {
      expect(serialized).not.toContain(forbidden);
    }
  });

  it("validates source payloads before diagnostics compatibility", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    sink.record(safeResult());
    const summary = formatMicroResponseDebugSnapshotSinkSummary({ sink, env: ENABLED_ENV });

    expect(validateMicroResponseDebugSnapshotSinkSummaryPayload(summary)).toEqual({
      ok: true,
      issues: [],
    });
    expect(validateMicroResponseDebugSnapshotSinkSummaryPayload({
      ...summary,
      runtime_effect: true,
    }).ok).toBe(false);
    expect(validateMicroResponseDebugSnapshotSinkSummaryPayload({
      ...summary,
      raw_transcript: "secret",
    }).ok).toBe(false);
  });

  it("creates diagnostics only for an enabled and available summary without mutating the source sink", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    sink.record(safeResult());
    const beforeList = sink.list();
    const beforeSummary = sink.summary();

    const diagnostics = createMicroResponseDebugSnapshotSinkSummaryDiagnostics({ sink, env: ENABLED_ENV });
    const afterList = sink.list();
    const afterSummary = sink.summary();

    expect(diagnostics.ok).toBe(true);
    expect(diagnostics.status).toBe("attached");
    expect(diagnostics.value?.micro_response_sink_summary).toMatchObject({
      status: "summary_available",
      record_count: 1,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
    });
    expect(afterList).toEqual(beforeList);
    expect(afterSummary).toEqual(beforeSummary);
  });

  it("keeps diagnostics absent when disabled or when the sink is missing", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    sink.record(safeResult());

    expect(createMicroResponseDebugSnapshotSinkSummaryDiagnostics({ sink, env: {} })).toMatchObject({
      ok: true,
      status: "absent",
      value: null,
    });
    expect(createMicroResponseDebugSnapshotSinkSummaryDiagnostics({ env: ENABLED_ENV })).toMatchObject({
      ok: true,
      status: "absent",
      value: null,
    });
  });

  it("can pass through the existing debug snapshot diagnostics sanitizer without schema changes", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    sink.record(safeResult());
    const diagnostics = createMicroResponseDebugSnapshotSinkSummaryDiagnostics({ sink, env: ENABLED_ENV });
    const session = new SessionManager().snapshot("session-debug-sink-summary-abcdef");

    const payload = createDebugSnapshotPayload(session, diagnostics.value ?? undefined);

    expect(payload.session.id).toBe("session-debug-sink-summary-abcdef");
    expect(payload.diagnostics?.micro_response_sink_summary).toMatchObject({
      source: "micro_response_runtime_dry_run_result_sink",
      status: "summary_available",
      summary_only: true,
    });
  });

  it("keeps multiple explicit sink instances isolated and output deterministic", () => {
    const sinkOne = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    const sinkTwo = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW + 1 });
    sinkOne.record(safeResult({ status: "dry_run_executed" }));
    sinkTwo.record(safeResult({ record_id: "result-other", status: "blocked_by_gate" }));

    const oneA = formatMicroResponseDebugSnapshotSinkSummary({ sink: sinkOne, env: ENABLED_ENV });
    const oneB = formatMicroResponseDebugSnapshotSinkSummary({ sink: sinkOne, env: ENABLED_ENV });
    const two = formatMicroResponseDebugSnapshotSinkSummary({ sink: sinkTwo, env: ENABLED_ENV });

    expect(oneA).toEqual(oneB);
    expect(oneA.status_breakdown).toEqual({ dry_run_executed: 1 });
    expect(two.status_breakdown).toEqual({ blocked_by_gate: 1 });
  });

  it("creates an inert source object with no scheduler, coordinator, live hook, WebSocket, endpoint, network, or file IO dependency", () => {
    const source = createMicroResponseDebugSnapshotSinkSummarySource({ env: ENABLED_ENV });
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    sink.record(safeResult());

    expect(source.source_type).toBe("micro_response_debug_snapshot_sink_summary_source");
    expect(source.read({ sink })).toMatchObject({
      status: "summary_available",
      record_count: 1,
    });
    expect(source.createDiagnostics({ sink }).status).toBe("attached");

    const sourceFile = readRepoFile("src/voice/microResponseDebugSnapshotSinkSummarySource.ts");
    for (const forbidden of [
      "runMicroResponseRuntimeLiveHookCoordinator",
      "runMicroResponseRuntimeAutoOpportunityDryRun",
      "runMicroResponseDryRunFromOpportunity",
      "evaluateMicroResponseDryRunSchedule",
      "CosyVoiceTtsProvider",
      "ClientMessage",
      "ServerMessage",
      "WebSocket",
      "fetch(",
      "XMLHttpRequest",
      "readFileSync",
      "writeFileSync",
      "createWriteStream",
      "startWebSocketServer",
      "audioRoute",
    ]) {
      expect(sourceFile).not.toContain(forbidden);
    }
  });
});
