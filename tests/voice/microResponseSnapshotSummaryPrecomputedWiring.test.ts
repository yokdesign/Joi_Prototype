import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import {
  createDebugSnapshotPayload,
  validateDebugSnapshotDiagnostics,
} from "../../src/debug/debugSnapshot.js";
import { EventBus } from "../../src/utils/events.js";
import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { ServerMessage, SessionRecord } from "../../src/types.js";
import {
  createMicroResponseTraceMetricsCollector,
  recordMicroResponseDryRunTrace,
  summarizeMicroResponseDryRunMetrics,
} from "../../src/voice/microResponseTraceMetricsCollector.js";
import { exportMicroResponseRuntimeTraceSummary } from "../../src/voice/microResponseRuntimeTraceSummaryExporter.js";
import type { MicroResponseRuntimeTraceSummaryExport } from "../../src/voice/microResponseRuntimeTraceSummaryExporter.js";
import type { MicroResponseDryRunTraceSummary } from "../../src/voice/microResponseDryRunEvidenceTrace.js";
import {
  extractMicroResponseRuntimeSummaryFromDebugSnapshot,
  formatMicroResponseRuntimeSnapshotSummaryForObserver,
  MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE,
} from "../../src/voice/microResponseRuntimeSnapshotSummaryAdapter.js";
import {
  attachPrecomputedMicroResponseSummaryToSnapshot,
  attachPrecomputedMicroResponseSummaryToSnapshotPayload,
  createMicroResponsePrecomputedSnapshotDiagnostics,
  getSnapshotWithPrecomputedMicroResponseSummary,
  isMicroResponseSnapshotSummaryWiringEnabled,
  MICRO_RESPONSE_PRECOMPUTED_SNAPSHOT_WIRING_VERSION,
  MICRO_RESPONSE_SNAPSHOT_SUMMARY_ENV_GATE,
} from "../../src/voice/microResponseSnapshotSummaryPrecomputedWiring.js";

const repoRoot = resolve(__dirname, "../..");

function readRepoFile(path: string): string {
  return readFileSync(resolve(repoRoot, path), "utf8");
}

function createSession(): SessionRecord {
  return new SessionManager().snapshot("session-micro-response-09c-abcdef");
}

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
    key_telemetry_labels: ["internal_evidence_only", "runtime_effect:false"],
    step_count: 5,
    redacted: true,
    ...overrides,
  };
}

function runtimeExportSummary(
  overrides: Partial<MicroResponseRuntimeTraceSummaryExport> = {},
): MicroResponseRuntimeTraceSummaryExport {
  const collector = createMicroResponseTraceMetricsCollector();
  recordMicroResponseDryRunTrace(collector, traceSummary());
  const metrics = summarizeMicroResponseDryRunMetrics(collector);
  const exported = exportMicroResponseRuntimeTraceSummary(metrics, {
    updated_at: "2026-06-04T00:00:00.000Z",
  });
  return {
    ...exported,
    ...overrides,
  };
}

function issueCodes(result: { issues: readonly { code: string }[] }): string[] {
  return result.issues.map((item) => item.code);
}

function microResponseDiagnostics(input: unknown): Record<string, unknown> {
  const diagnostics = input as Record<string, unknown>;
  return diagnostics[MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE] as Record<
    string,
    unknown
  >;
}

describe("micro-response precomputed debug snapshot summary wiring", () => {
  beforeEach(() => {
    expect(existsSync(resolve(repoRoot, "src/voice/microResponseSnapshotSummaryPrecomputedWiring.ts"))).toBe(
      true,
    );
  });

  it("keeps the wiring gated and inert by default", () => {
    expect(MICRO_RESPONSE_PRECOMPUTED_SNAPSHOT_WIRING_VERSION).toBe(
      "micro-response-precomputed-snapshot-wiring-v1",
    );
    expect(MICRO_RESPONSE_SNAPSHOT_SUMMARY_ENV_GATE).toBe(
      "JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY",
    );
    expect(isMicroResponseSnapshotSummaryWiringEnabled()).toBe(false);
    expect(
      isMicroResponseSnapshotSummaryWiringEnabled({
        [MICRO_RESPONSE_SNAPSHOT_SUMMARY_ENV_GATE]: "true",
      }),
    ).toBe(true);
    expect(
      isMicroResponseSnapshotSummaryWiringEnabled({
        [MICRO_RESPONSE_SNAPSHOT_SUMMARY_ENV_GATE]: "1",
      }),
    ).toBe(false);
  });

  it("treats missing precomputed summary as an absent no-op", () => {
    expect(createMicroResponsePrecomputedSnapshotDiagnostics(undefined)).toMatchObject({
      ok: true,
      status: "absent",
      value: null,
      issues: [],
    });
    expect(createMicroResponsePrecomputedSnapshotDiagnostics(null)).toMatchObject({
      ok: true,
      status: "absent",
      value: null,
      issues: [],
    });

    const payload = createDebugSnapshotPayload(createSession());
    const attached = attachPrecomputedMicroResponseSummaryToSnapshotPayload(payload, undefined);
    expect(attached.ok).toBe(true);
    expect(attached.status).toBe("absent");
    expect(attached.value).toBe(payload);
  });

  it("creates diagnostics only from an explicit runtime_export summary", () => {
    const diagnostics = createMicroResponsePrecomputedSnapshotDiagnostics(runtimeExportSummary());

    expect(diagnostics.ok).toBe(true);
    expect(diagnostics.status).toBe("attached");
    const diagnosticsValidation = validateDebugSnapshotDiagnostics(diagnostics.value ?? undefined);
    expect(diagnosticsValidation.ok).toBe(true);
    expect(diagnosticsValidation.issues).toEqual([]);
    expect(microResponseDiagnostics(diagnostics.value).source).toBe("runtime_export");
  });

  it("attaches an observer-safe summary to an existing payload without mutating it", () => {
    const payload = createDebugSnapshotPayload(createSession(), {
      runtime_metrics: {
        observer_only: true,
        latency_ms: 12,
      },
    });

    const attached = attachPrecomputedMicroResponseSummaryToSnapshotPayload(
      payload,
      runtimeExportSummary(),
    );

    expect(attached.ok).toBe(true);
    expect(attached.status).toBe("attached");
    expect(attached.value).not.toBe(payload);
    expect(attached.value.session).toBe(payload.session);
    expect(payload.diagnostics).not.toHaveProperty("micro_response");
    expect(attached.value.diagnostics?.runtime_metrics).toEqual({
      observer_only: true,
      latency_ms: 12,
    });
    expect(microResponseDiagnostics(attached.value.diagnostics).source).toBe("runtime_export");
  });

  it("rejects dry-run observer fixtures and preserves the original payload", () => {
    const payload = createDebugSnapshotPayload(createSession());
    const rejected = attachPrecomputedMicroResponseSummaryToSnapshotPayload(
      payload,
      {
        ...runtimeExportSummary(),
        source: "fixture",
      },
    );

    expect(rejected.ok).toBe(false);
    expect(rejected.status).toBe("rejected");
    expect(rejected.value).toBe(payload);
    expect(issueCodes(rejected)).toContain("E_SOURCE_NOT_RUNTIME_EXPORT");
    expect(JSON.stringify(rejected.value)).not.toContain("micro_response");
  });

  it("rejects summaries with runtime side-effect flags or counters", () => {
    const rejectedFlags = createMicroResponsePrecomputedSnapshotDiagnostics(
      runtimeExportSummary({
        runtime_effect: true as false,
      }),
    );
    expect(rejectedFlags.ok).toBe(false);
    expect(issueCodes(rejectedFlags)).toContain("E_RUNTIME_EFFECT_NOT_FALSE");

    const rejectedCounters = createMicroResponsePrecomputedSnapshotDiagnostics(
      runtimeExportSummary({
        runtime_effect_count: 1,
        counters: {
          ...runtimeExportSummary().counters,
          runtime_effect_count: 1,
        },
      }),
    );
    expect(rejectedCounters.ok).toBe(false);
    expect(issueCodes(rejectedCounters)).toContain("E_RUNTIME_SIDE_EFFECT_COUNTER_NOT_ZERO");
  });

  it("rejects raw transcript, audio, prompt/reference, OPC path, and playback implications", () => {
    const summary = {
      ...(runtimeExportSummary() as Record<string, unknown>),
      raw_text: "不要进入 diagnostics",
      audio_path: "/data/joi-voice-lab/assets/micro-response/unsafe.wav",
      prompt_wav: "prompt.wav",
      reference_audio: "reference.wav",
      playback_started: true,
    };

    const rejected = createMicroResponsePrecomputedSnapshotDiagnostics(summary);

    expect(rejected.ok).toBe(false);
    expect(issueCodes(rejected)).toContain("ADAPTER_FORBIDDEN_FIELD_PRESENT");
    expect(JSON.stringify(rejected.value)).not.toContain("/data/joi-voice-lab");
    expect(JSON.stringify(rejected.value)).not.toContain("prompt.wav");
  });

  it("attaches summaries to debug_snapshot server messages only", () => {
    const session = createSession();
    const snapshot: ServerMessage = {
      type: "debug_snapshot",
      payload: createDebugSnapshotPayload(session),
    };

    const attached = attachPrecomputedMicroResponseSummaryToSnapshot(
      snapshot,
      runtimeExportSummary(),
    );

    expect(attached.ok).toBe(true);
    expect(attached.status).toBe("attached");
    expect(attached.value.type).toBe("debug_snapshot");
    if (attached.value.type !== "debug_snapshot") {
      throw new Error("expected debug_snapshot");
    }
    const payload = attached.value.payload as typeof attached.value.payload & {
      diagnostics?: Record<string, unknown>;
    };
    expect(payload.session.id).toBe(session.id);
    expect(microResponseDiagnostics(payload.diagnostics).source).toBe("runtime_export");

    const notSnapshot = {
      type: "session_started",
      payload: { session },
    } as ServerMessage;
    const rejected = attachPrecomputedMicroResponseSummaryToSnapshot(
      notSnapshot,
      runtimeExportSummary(),
    );
    expect(rejected.ok).toBe(false);
    expect(rejected.status).toBe("rejected");
    expect(issueCodes(rejected)).toContain("PRECOMPUTED_WIRING_NOT_DEBUG_SNAPSHOT");
  });

  it("lets an explicit caller request a snapshot with a supplied precomputed summary", () => {
    const sent: ServerMessage[] = [];
    const sessions = new SessionManager();
    const orchestrator = new DuplexOrchestrator(
      new EventBus(),
      sessions,
      (message) => sent.push(message),
    );
    orchestrator.startSession("session-micro-response-09c-live", "dev");
    const session = sessions.snapshot("session-micro-response-09c-live");

    const attached = getSnapshotWithPrecomputedMicroResponseSummary(
      orchestrator,
      session.id,
      runtimeExportSummary(),
      {
        diagnostics: {
          runtime_metrics: {
            observer_only: true,
          },
        },
      },
    );

    expect(attached.ok).toBe(true);
    expect(attached.status).toBe("attached");
    expect(attached.value.type).toBe("debug_snapshot");
    if (attached.value.type !== "debug_snapshot") {
      throw new Error("expected debug_snapshot");
    }
    const payload = attached.value.payload as typeof attached.value.payload & {
      diagnostics?: Record<string, unknown>;
    };
    expect(payload.diagnostics?.runtime_metrics).toEqual({ observer_only: true });
    expect(microResponseDiagnostics(payload.diagnostics).source).toBe("runtime_export");

    const defaultSnapshot = orchestrator.getSnapshot(session.id);
    expect(defaultSnapshot.type).toBe("debug_snapshot");
    if (defaultSnapshot.type !== "debug_snapshot") {
      throw new Error("expected debug_snapshot");
    }
    const defaultPayload = defaultSnapshot.payload as typeof defaultSnapshot.payload & {
      diagnostics?: Record<string, unknown>;
    };
    expect(defaultPayload.diagnostics).toBeUndefined();
  });

  it("remains compatible with the 09A observer adapter extraction path", () => {
    const snapshot = attachPrecomputedMicroResponseSummaryToSnapshot(
      {
        type: "debug_snapshot",
        payload: createDebugSnapshotPayload(createSession()),
      },
      runtimeExportSummary(),
    );

    expect(snapshot.ok).toBe(true);
    const extracted = extractMicroResponseRuntimeSummaryFromDebugSnapshot(snapshot.value);
    expect(extracted.ok).toBe(true);
    expect(extracted.value?.source).toBe("runtime_export");

    const formatted = formatMicroResponseRuntimeSnapshotSummaryForObserver(snapshot.value);
    expect(formatted.ok).toBe(true);
    expect(formatted.value?.debug_summary_type).toBe(
      "micro_response_trace_metrics_debug_summary",
    );
    expect(formatted.value?.source).toBe("runtime_export");
  });

  it("does not auto-wire WebSocket debug_snapshot requests", () => {
    const serverSource = readRepoFile("src/websocket/server.ts");

    expect(serverSource).toContain("const snapshot = orch.getSnapshot(safe.sessionId);");
    expect(serverSource).not.toContain("getSnapshotWithPrecomputedMicroResponseSummary");
    expect(serverSource).not.toContain("attachPrecomputedMicroResponseSummary");
    expect(serverSource).not.toContain("microResponseSnapshotSummaryPrecomputedWiring");
  });

  it("does not change the public debug_snapshot endpoint or message contract", () => {
    const protocolSource = readRepoFile("src/websocket/protocol.ts");
    const typesSource = readRepoFile("src/types.ts");
    const providerInterfaceSource = readRepoFile("src/providers/interfaces.ts");
    const cosyVoiceProviderSource = readRepoFile("src/providers/cosyVoiceTtsProvider.ts");
    const debugHtmlSource = readRepoFile("public/debug.html");

    expect(protocolSource).toContain("payload: z.object({}).optional()");
    expect(typesSource).toContain('type: "debug_snapshot";');
    expect(typesSource).toContain("payload?: Record<string, never>;");
    expect(typesSource).not.toContain("debug_micro_response");
    expect(protocolSource).not.toContain("debug_micro_response");
    expect(providerInterfaceSource).not.toContain("micro_response");
    expect(cosyVoiceProviderSource).not.toContain("micro_response");
    expect(debugHtmlSource).not.toContain("micro_response");
  });

  it("keeps the helper free of scheduler, provider, audio, network, file, and OPC calls", () => {
    const source = readRepoFile("src/voice/microResponseSnapshotSummaryPrecomputedWiring.ts");

    expect(source).not.toContain("evaluateMicroResponseDryRunSchedule");
    expect(source).not.toContain("MicroResponseProvider");
    expect(source).not.toContain("MixerPolicy");
    expect(source).not.toContain("NoSelfTriggerPolicy");
    expect(source).not.toContain("DryRunScheduler");
    expect(source).not.toContain("CosyVoiceTtsProvider");
    expect(source).not.toContain("streamSpeak");
    expect(source).not.toContain("synthesize");
    expect(source).not.toContain("new WebSocket");
    expect(source).not.toContain("fetch(");
    expect(source).not.toContain("XMLHttpRequest");
    expect(source).not.toContain("new Audio");
    expect(source).not.toContain("createElement(\"audio\")");
    expect(source).not.toContain("createElement('audio')");
    expect(source).not.toContain("from \"node:fs\"");
    expect(source).not.toContain("from 'node:fs'");
    expect(source).not.toContain("readFile");
    expect(source).not.toContain("writeFile");
    expect(source).not.toContain("/data/joi-voice-lab/");
    expect(source).not.toContain("/api/");
  });
});
