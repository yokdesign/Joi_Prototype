import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  createMicroResponseRuntimeDryRunResultSink,
  createMicroResponseRuntimeDryRunResultSinkNoop,
  formatMicroResponseRuntimeDryRunResultSinkSummary,
  isMicroResponseRuntimeDryRunResultSinkEnabled,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_RECORD_VERSION,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_VERSION,
  sanitizeMicroResponseRuntimeDryRunResult,
  validateMicroResponseRuntimeDryRunResultSinkInput,
} from "../../src/voice/microResponseRuntimeDryRunResultSink.js";

const NOW = 1780622400000;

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
    selected_text_label: "嗯",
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

function safeBridgeLikeResult(): Record<string, unknown> {
  return {
    status: "dry_run_executed",
    sessionId: "session-safe-bridge",
    turnId: "turn-safe-bridge",
    gates: {
      opportunity: { enabled: true },
      scheduler: { enabled: true },
      metrics: { enabled: true },
      result_sink: { enabled: true },
    },
    bridge_result: {
      trace_summary: {
        final_action: "would_suppress",
        selected_asset_id: "asset_presence_safe_001",
        selected_category: "presence",
        selected_text_label: "我在",
        main_blocking_reason: "user_speaking_suppressed",
        step_count: 4,
        redacted: true,
      },
      evidence_trace_validation: { ok: true },
    },
    metrics_record_result: {
      summary: {
        trace_count: 2,
        dry_run_total: 2,
        validation_ok: true,
        redaction_status: "summary_only",
        runtime_effect_count: 0,
        playback_started_count: 0,
        client_event_emitted_count: 0,
      },
    },
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
  };
}

function unsafeOpcPath(): string {
  return ["/data", "joi-voice-lab", "assets", "micro-response", "unsafe.wav"].join("/");
}

describe("microResponseRuntimeDryRunResultSink", () => {
  it("keeps the result sink gate disabled by default and enabled only by literal true", () => {
    expect(MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_VERSION).toBe(
      "micro-response-runtime-dry-run-result-sink-v1",
    );
    expect(MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_RECORD_VERSION).toBe(
      "micro-response-runtime-dry-run-result-record-v1",
    );
    expect(isMicroResponseRuntimeDryRunResultSinkEnabled({})).toBe(false);
    expect(isMicroResponseRuntimeDryRunResultSinkEnabled({
      [MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE]: "true",
    })).toBe(true);
    for (const value of ["TRUE", "True", "1", "yes", "false", ""]) {
      expect(isMicroResponseRuntimeDryRunResultSinkEnabled({
        [MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE]: value,
      })).toBe(false);
    }
  });

  it("keeps the noop sink safe and stores nothing", () => {
    const sink = createMicroResponseRuntimeDryRunResultSinkNoop();
    const recorded = sink.record(safeResult());

    expect(sink.enabled).toBe(false);
    expect(recorded.ok).toBe(false);
    expect(recorded.status).toBe("disabled");
    expect(recorded.value).toBeNull();
    expect(sink.latest()).toBeNull();
    expect(sink.list()).toEqual([]);
    expect(sink.summary()).toMatchObject({
      enabled: false,
      record_count: 0,
      max_records: 0,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      debug_snapshot_attached: false,
    });
  });

  it("records a safe minimal result into an explicit in-memory sink", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({
      maxRecords: 4,
      now: () => NOW,
    });
    const recorded = sink.record(safeResult());

    expect(recorded.ok).toBe(true);
    expect(recorded.status).toBe("recorded");
    expect(recorded.value).toMatchObject({
      record_id: "result-safe-001",
      created_at_ms: NOW,
      source: "runtime-auto-opportunity-dry-run",
      status: "dry_run_executed",
      final_action: "would_allow",
      selected_asset_id: "asset_ack_safe_001",
      dry_run_only: true,
      non_client_visible: true,
      non_session_payload: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      debug_snapshot_attached: false,
    });
    expect(sink.list()).toHaveLength(1);
  });

  it("returns the latest record as the most recent safe record", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    sink.record(safeResult({ record_id: "result-one", status: "blocked_by_gate" }));
    sink.record(safeResult({ record_id: "result-two", status: "dry_run_executed" }));

    expect(sink.latest()?.record_id).toBe("result-two");
    expect(sink.latest()?.status).toBe("dry_run_executed");
  });

  it("returns bounded list snapshots and evicts oldest records over capacity", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({
      maxRecords: 2,
      now: () => NOW,
    });

    sink.record(safeResult({ record_id: "result-one", status: "blocked_by_gate" }));
    sink.record(safeResult({ record_id: "result-two", status: "would_delay" }));
    sink.record(safeResult({ record_id: "result-three", status: "dry_run_executed" }));

    expect(sink.list().map((item) => item.record_id)).toEqual(["result-two", "result-three"]);
    expect(sink.summary().record_count).toBe(2);
    expect(sink.summary().max_records).toBe(2);
  });

  it("rejects invalid or missing input and sanitizes invalid input to null", () => {
    for (const input of [null, undefined, "raw text", 42, ["not", "record"]]) {
      const validation = validateMicroResponseRuntimeDryRunResultSinkInput(input);
      expect(validation.ok).toBe(false);
      expect(sanitizeMicroResponseRuntimeDryRunResult(input)).toBeNull();
    }

    const sink = createMicroResponseRuntimeDryRunResultSink();
    const rejected = sink.record(null);
    expect(rejected.ok).toBe(false);
    expect(rejected.status).toBe("rejected");
    expect(sink.list()).toEqual([]);
  });

  it("rejects suspicious raw fields instead of storing raw transcript, audio, path, client, server, debug, or session payloads", () => {
    for (const extra of [
      { rawTranscript: "raw user transcript" },
      { transcript: "raw transcript" },
      { rawAudio: "data:audio/wav;base64,aaaa" },
      { audio: "binary-like-audio" },
      { audioPath: unsafeOpcPath() },
      { wav: "unsafe.wav" },
      { mp3: "unsafe.mp3" },
      { filePath: "/tmp/unsafe.wav" },
      { path: "/tmp/unsafe.wav" },
      { clientMessage: { type: "tts_chunk" } },
      { serverMessage: { type: "debug_snapshot" } },
      { debugSnapshot: { payload: { session: "raw" } } },
      { sessionPayload: { transcript: "raw session transcript" } },
      { messages: [{ text: "raw message" }] },
      { text: "raw user text" },
      { prompt: "raw prompt" },
      { prompt_wav: "prompt.wav" },
      { reference_audio: "reference.wav" },
      { provider_raw_response: { text: "raw vendor payload" } },
      { runtime_effect: true },
      { playback_started: true },
      { client_event_emitted: true },
    ]) {
      const input = safeResult(extra);
      const validation = validateMicroResponseRuntimeDryRunResultSinkInput(input);
      const sink = createMicroResponseRuntimeDryRunResultSink();
      const recorded = sink.record(input);

      expect(validation.ok).toBe(false);
      expect(recorded.ok).toBe(false);
      expect(recorded.status).toBe("rejected");
      expect(recorded.value).toBeNull();
      expect(sink.list()).toEqual([]);
    }
  });

  it("stores only allow-listed safe metadata and no raw payload field names or OPC/audio values", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    sink.record(safeResult());
    const serialized = JSON.stringify(sink.latest());

    for (const forbidden of [
      "rawTranscript",
      "raw_transcript",
      "rawAudio",
      "audioPath",
      "clientMessage",
      "serverMessage",
      "debugSnapshot",
      "sessionPayload",
      "messages",
      "prompt_wav",
      "/data/joi-voice-lab",
      "data:audio",
      "provider_raw_response",
    ]) {
      expect(serialized).not.toContain(forbidden);
    }
    expect(serialized).toContain("metadata_allowlist_only");
    expect(serialized).toContain("client_server_payload_omitted");
  });

  it("summarizes safe counts and statuses only", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({
      maxRecords: 4,
      now: () => NOW,
    });
    sink.record(safeResult({ record_id: "result-one", status: "blocked_by_gate", final_action: "blocked_by_gate" }));
    sink.record(safeResult({ record_id: "result-two", status: "dry_run_executed", final_action: "would_allow" }));

    const summary = formatMicroResponseRuntimeDryRunResultSinkSummary(sink);

    expect(summary).toMatchObject({
      summary_type: "micro_response_runtime_dry_run_result_sink_summary",
      enabled: true,
      record_count: 2,
      max_records: 4,
      latest_record_id: "result-two",
      latest_status: "dry_run_executed",
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      debug_snapshot_attached: false,
    });
    expect(summary.status_breakdown).toEqual({
      blocked_by_gate: 1,
      dry_run_executed: 1,
    });
    expect(summary.final_action_breakdown).toEqual({
      blocked_by_gate: 1,
      would_allow: 1,
    });
    expect(JSON.stringify(summary)).not.toContain("selected_text_label");
  });

  it("accepts a mocked safe 09M-N dry-run output summary without invoking live runtime", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    const recorded = sink.record(safeBridgeLikeResult());

    expect(recorded.ok).toBe(true);
    expect(recorded.value).toMatchObject({
      session_id: "session-safe-bridge",
      turn_id: "turn-safe-bridge",
      status: "dry_run_executed",
      final_action: "would_suppress",
      reason: "user_speaking_suppressed",
      selected_asset_id: "asset_presence_safe_001",
      selected_category: "presence",
      selected_text_label: "我在",
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      debug_snapshot_attached: false,
    });
    expect(recorded.value?.gate_state).toEqual({
      opportunity_enabled: true,
      scheduler_enabled: true,
      metrics_enabled: true,
      result_sink_enabled: true,
    });
    expect(recorded.value?.metrics_summary.trace_count).toBe(2);
  });

  it("clears records without side effects", () => {
    const sink = createMicroResponseRuntimeDryRunResultSink({ now: () => NOW });
    sink.record(safeResult());
    const cleared = sink.clear();

    expect(cleared.ok).toBe(true);
    expect(cleared.status).toBe("cleared");
    expect(cleared.value).toBeNull();
    expect(sink.latest()).toBeNull();
    expect(sink.list()).toEqual([]);
  });

  it("does not import runtime, WebSocket, endpoint, provider, playback, OPC, TTS, debug snapshot, or public client surfaces", () => {
    const source = readRepoFile("src/voice/microResponseRuntimeDryRunResultSink.ts");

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
