import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { createDebugSnapshotPayload } from "../../src/debug/debugSnapshot.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { MicroResponseDryRunTraceSummary } from "../../src/voice/microResponseDryRunEvidenceTrace.js";
import {
  createMicroResponseTraceMetricsCollector,
  recordMicroResponseDryRunTrace,
  summarizeMicroResponseDryRunMetrics,
} from "../../src/voice/microResponseTraceMetricsCollector.js";
import {
  createEmptyMicroResponseRuntimeTraceSummary,
  exportMicroResponseRuntimeTraceSummary,
} from "../../src/voice/microResponseRuntimeTraceSummaryExporter.js";
import type { MicroResponseRuntimeTraceSummaryExport } from "../../src/voice/microResponseRuntimeTraceSummaryExporter.js";
import {
  MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE,
  MICRO_RESPONSE_RUNTIME_SNAPSHOT_SUMMARY_ADAPTER_VERSION,
  attachMicroResponseRuntimeSummaryToDebugSnapshotPayload,
  createMicroResponseRuntimeDebugSnapshotPayload,
  createMicroResponseRuntimeSnapshotDiagnostics,
  extractMicroResponseRuntimeSummaryFromDebugSnapshot,
  formatMicroResponseRuntimeSnapshotSummaryForObserver,
  validateMicroResponseRuntimeSnapshotSummary,
} from "../../src/voice/microResponseRuntimeSnapshotSummaryAdapter.js";

function createSession() {
  return new SessionManager().snapshot("session-micro-response-09a-abcdef");
}

function traceSummary(overrides: Partial<MicroResponseDryRunTraceSummary> = {}): MicroResponseDryRunTraceSummary {
  return {
    final_action: "would_allow",
    selected_asset_id: "08c_r2_ack_zh_soft_001.wav",
    selected_text_label: "acknowledgement_safe_label",
    main_blocking_reason: null,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    key_telemetry_labels: ["internal_evidence_only", "runtime_effect:false"],
    step_count: 5,
    redacted: true,
    ...overrides,
  };
}

function runtimeExportSummary(): MicroResponseRuntimeTraceSummaryExport {
  const collector = createMicroResponseTraceMetricsCollector();
  recordMicroResponseDryRunTrace(collector, traceSummary());
  const metrics = summarizeMicroResponseDryRunMetrics(collector);
  return exportMicroResponseRuntimeTraceSummary(metrics, { updated_at: "2026-06-04T00:00:00.000Z" });
}

function codes(result: { readonly issues: readonly { readonly code: string }[] }) {
  return result.issues.map((issue) => issue.code);
}

function microResponsePayload(value: unknown): Record<string, unknown> {
  expect(value).toBeTruthy();
  expect(typeof value).toBe("object");
  return value as Record<string, unknown>;
}

describe("microResponseRuntimeSnapshotSummaryAdapter", () => {
  it("exposes an internal-only version and stable diagnostics namespace", () => {
    expect(MICRO_RESPONSE_RUNTIME_SNAPSHOT_SUMMARY_ADAPTER_VERSION).toBe(
      "micro-response-runtime-snapshot-summary-adapter-v1",
    );
    expect(MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE).toBe("micro_response");
  });

  it("creates redaction-safe diagnostics for a valid runtime export summary", () => {
    const summary = runtimeExportSummary();
    const diagnostics = createMicroResponseRuntimeSnapshotDiagnostics(summary);

    expect(diagnostics.ok).toBe(true);
    expect(diagnostics.issues).toEqual([]);
    const micro = microResponsePayload(diagnostics.value?.micro_response);
    expect(micro.source).toBe("runtime_export");
    expect(micro.source_label).toBe("Runtime export");
    expect(micro.dry_run_only).toBe(true);
    expect(micro.no_audio_playback).toBe(true);
    expect(micro.observer_safe).toBe(true);
    expect(micro.runtime_effect).toBe(false);
    expect(micro.playback_started).toBe(false);
    expect(micro.client_event_emitted).toBe(false);
    expect(micro.dry_run_total).toBe(1);
    expect(micro.runtime_effect_count).toBe(0);
    expect(micro.playback_started_count).toBe(0);
    expect(micro.client_event_emitted_count).toBe(0);
    expect(micro.safety_warning).toBeNull();

    const serialized = JSON.stringify(diagnostics.value);
    expect(serialized).not.toContain("raw_transcript");
    expect(serialized).not.toContain("raw_audio");
    expect(serialized).not.toContain("audio_base64");
    expect(serialized).not.toContain("prompt_wav");
    expect(serialized).not.toContain("reference_audio");
  });

  it("attaches diagnostics without mutating the original debug snapshot payload", () => {
    const summary = runtimeExportSummary();
    const session = createSession();
    const basePayload = createDebugSnapshotPayload(session, {
      runtime_metrics: {
        observer_only: true,
      },
    });

    const attached = attachMicroResponseRuntimeSummaryToDebugSnapshotPayload(basePayload, summary);

    expect(attached.ok).toBe(true);
    expect(attached.value?.session).toEqual(session);
    expect(attached.value?.diagnostics?.runtime_metrics).toEqual({ observer_only: true });
    expect(attached.value?.diagnostics).toHaveProperty("micro_response");
    expect(basePayload.diagnostics).not.toHaveProperty("micro_response");
  });

  it("creates a debug snapshot payload from session plus runtime export summary", () => {
    const result = createMicroResponseRuntimeDebugSnapshotPayload(createSession(), runtimeExportSummary(), {
      diagnostics: {
        runtime_metrics: { observer_only: true },
      },
    });

    expect(result.ok).toBe(true);
    expect(result.value?.session.id).toBe("session-micro-response-09a-abcdef");
    expect(result.value?.diagnostics?.runtime_metrics).toEqual({ observer_only: true });
    expect(result.value?.diagnostics?.micro_response).toMatchObject({
      source: "runtime_export",
      dry_run_only: true,
      no_audio_playback: true,
      observer_safe: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
    });
  });

  it("extracts observer-safe payloads from debug snapshot payloads and server-message-like envelopes", () => {
    const payload = createMicroResponseRuntimeDebugSnapshotPayload(createSession(), runtimeExportSummary()).value!;
    const fromPayload = extractMicroResponseRuntimeSummaryFromDebugSnapshot(payload);
    const fromServerMessage = extractMicroResponseRuntimeSummaryFromDebugSnapshot({
      type: "debug_snapshot",
      sessionId: payload.session.id,
      seq: 7,
      timestamp: 1_000,
      payload,
    });

    expect(fromPayload.ok).toBe(true);
    expect(fromServerMessage.ok).toBe(true);
    expect(fromPayload.value).toMatchObject({
      source: "runtime_export",
      source_label: "Runtime export",
      dry_run_only: true,
      no_audio_playback: true,
      observer_safe: true,
    });
    expect(fromServerMessage.value).toEqual(fromPayload.value);
  });

  it("does not default-fill micro_response diagnostics in ordinary snapshots", () => {
    const payload = createDebugSnapshotPayload(createSession());
    const extracted = extractMicroResponseRuntimeSummaryFromDebugSnapshot(payload);
    const validation = validateMicroResponseRuntimeSnapshotSummary(payload);

    expect(payload).not.toHaveProperty("diagnostics");
    expect(extracted.ok).toBe(true);
    expect(extracted.value).toBeNull();
    expect(validation.ok).toBe(false);
    expect(codes(validation)).toContain("ADAPTER_MICRO_RESPONSE_SUMMARY_MISSING");
  });

  it("rejects fixture source and non-runtime summaries", () => {
    const invalid = {
      ...runtimeExportSummary(),
      source: "fixture",
    };
    const validation = validateMicroResponseRuntimeSnapshotSummary(invalid);

    expect(validation.ok).toBe(false);
    expect(codes(validation)).toContain("E_SOURCE_NOT_RUNTIME_EXPORT");
  });

  it("rejects runtime, playback, client-event flags and non-zero side-effect counters", () => {
    const summary = runtimeExportSummary();
    for (const invalid of [
      { ...summary, runtime_effect: true },
      { ...summary, playback_started: true },
      { ...summary, client_event_emitted: true },
      { ...summary, runtime_effect_count: 1, counters: { ...summary.counters, runtime_effect_count: 1 } },
      { ...summary, playback_started_count: 1, counters: { ...summary.counters, playback_started_count: 1 } },
      { ...summary, client_event_emitted_count: 1, counters: { ...summary.counters, client_event_emitted_count: 1 } },
    ]) {
      const validation = validateMicroResponseRuntimeSnapshotSummary(invalid);
      const diagnostics = createMicroResponseRuntimeSnapshotDiagnostics(invalid);
      expect(validation.ok).toBe(false);
      expect(diagnostics.ok).toBe(false);
    }
  });

  it("rejects raw trace, raw text, audio, reference, local path, and playback URL fields", () => {
    const unsafePath = ["/data", "joi-voice-lab", "assets", "micro-response", "private.wav"].join("/");
    const unsafe = {
      ...runtimeExportSummary(),
      raw_trace: { long_text: "private text should not be exported" },
      playback_url: "local-debug-url",
      nested: {
        raw_user_text: "private user wording",
        local_audio_path: unsafePath,
        prompt_wav: "reference_audio.wav",
      },
    };

    const validation = validateMicroResponseRuntimeSnapshotSummary(unsafe);
    const diagnostics = createMicroResponseRuntimeSnapshotDiagnostics(unsafe);
    const issueCodes = codes(validation);

    expect(validation.ok).toBe(false);
    expect(diagnostics.ok).toBe(false);
    expect(issueCodes).toContain("ADAPTER_FORBIDDEN_FIELD_PRESENT");
    expect(issueCodes).toContain("ADAPTER_FORBIDDEN_VALUE_PRESENT");
    expect(JSON.stringify(diagnostics)).not.toContain("private text should not be exported");
    expect(JSON.stringify(diagnostics)).not.toContain(unsafePath);
  });

  it("rejects source validation failure before snapshot attachment", () => {
    const invalid = {
      ...runtimeExportSummary(),
      validation: { ok: false, error_count: 1, warning_count: 0 },
    };
    const validation = validateMicroResponseRuntimeSnapshotSummary(invalid);

    expect(validation.ok).toBe(false);
    expect(codes(validation)).toContain("ADAPTER_SOURCE_VALIDATION_NOT_OK");
  });

  it("does not overwrite an existing micro_response diagnostics namespace", () => {
    const payload = createDebugSnapshotPayload(createSession(), {
      micro_response: createEmptyMicroResponseRuntimeTraceSummary({ updated_at: "2026-06-04T00:00:00.000Z" }),
    });
    const result = attachMicroResponseRuntimeSummaryToDebugSnapshotPayload(payload, runtimeExportSummary());

    expect(result.ok).toBe(false);
    expect(codes(result)).toContain("ADAPTER_NAMESPACE_COLLISION");
  });

  it("formats direct summaries into observer-safe payloads", () => {
    const formatted = formatMicroResponseRuntimeSnapshotSummaryForObserver(runtimeExportSummary());

    expect(formatted.ok).toBe(true);
    expect(formatted.value).toMatchObject({
      source: "runtime_export",
      debug_summary_type: "micro_response_trace_metrics_debug_summary",
      validation: { ok: true, error_count: 0 },
      safety_warning: null,
    });
  });

  it("runs the internal metrics collector -> runtime export -> snapshot diagnostics -> observer payload chain", () => {
    const collector = createMicroResponseTraceMetricsCollector();
    const metrics = recordMicroResponseDryRunTrace(collector, traceSummary());
    const runtimeExport = exportMicroResponseRuntimeTraceSummary(metrics, { updated_at: "2026-06-04T00:00:00.000Z" });
    const snapshot = createMicroResponseRuntimeDebugSnapshotPayload(createSession(), runtimeExport);
    const observerPayload = extractMicroResponseRuntimeSummaryFromDebugSnapshot(snapshot.value);

    expect(collector.records).toHaveLength(1);
    expect(runtimeExport.source).toBe("runtime_export");
    expect(snapshot.ok).toBe(true);
    expect(observerPayload.ok).toBe(true);
    expect(observerPayload.value).toMatchObject({
      dry_run_total: 1,
      would_allow_count: 1,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
    });
  });

  it("does not add network, audio, endpoint, runtime module, provider, OPC, or client event behavior", () => {
    const source = readFileSync("src/voice/microResponseRuntimeSnapshotSummaryAdapter.ts", "utf8");
    expect(source).not.toMatch(/\bfetch\s*\(/);
    expect(source).not.toContain("XMLHttpRequest");
    expect(source).not.toContain("WebSocket");
    expect(source).not.toContain("ws.send");
    expect(source).not.toContain("new Audio");
    expect(source).not.toMatch(/createElement\(\s*["']audio["']/);
    expect(source).not.toContain("/api/");
    expect(source).not.toContain("ServerMessage");
    expect(source).not.toContain("ClientMessage");
    expect(source).not.toContain("CosyVoiceTtsProvider");
    expect(source).not.toContain("evaluateMicroResponseDryRunSchedule");
    expect(source).not.toContain("createMicroResponseProviderFromRegistryObject");
    expect(source).not.toContain("synthesize");
    expect(source).not.toContain("streamSpeak");
    expect(source).not.toContain("111.47.157.18");
    expect(source).not.toMatch(/8891|8897/);
    expect(source).not.toMatch(/from "node:fs"|readFile|writeFile/);
  });

  it("does not change endpoint, WebSocket schema, provider interface, or Debug Console files", () => {
    const contractFiles = [
      "src/types.ts",
      "src/websocket/protocol.ts",
      "src/websocket/server.ts",
      "src/providers/interfaces.ts",
      "src/providers/cosyVoiceTtsProvider.ts",
      "public/debug.html",
    ];
    for (const file of contractFiles) {
      if (!existsSync(file)) continue;
      const text = readFileSync(file, "utf8");
      expect(text).not.toContain("microResponseRuntimeSnapshotSummaryAdapter");
      expect(text).not.toContain("micro-response-runtime-snapshot-summary-adapter-v1");
    }

    expect(readFileSync("src/websocket/protocol.ts", "utf8")).toContain("payload: z.object({}).optional()");
    expect(readFileSync("src/types.ts", "utf8")).toContain('type: "debug_snapshot"');
    expect(readFileSync("src/types.ts", "utf8")).toContain("payload?: Record<string, never>");
  });
});
