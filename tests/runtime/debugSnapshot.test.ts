import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { SessionManager } from "../../src/session/sessionManager.js";
import {
  createDebugSnapshotPayload,
  sanitizeDebugSnapshotDiagnostics,
  validateDebugSnapshotDiagnostics,
} from "../../src/debug/debugSnapshot.js";

function createSession() {
  return new SessionManager().snapshot("session-debug-surface");
}

function readSource(path: string): string {
  return readFileSync(path, "utf8");
}

describe("runtime debug snapshot extension surface", () => {
  it("keeps payload.session as the stable core and omits diagnostics by default", () => {
    const session = createSession();
    const payload = createDebugSnapshotPayload(session);

    expect(payload.session).toEqual(session);
    expect(payload).not.toHaveProperty("diagnostics");
  });

  it("can add an explicit empty diagnostics envelope safely", () => {
    const payload = createDebugSnapshotPayload(createSession(), {});

    expect(payload.diagnostics).toEqual({});
    expect(payload.session).not.toHaveProperty("diagnostics");
    expect(payload.session).not.toHaveProperty("debug_extensions");
  });

  it("can add namespaced redaction-safe diagnostics", () => {
    const payload = createDebugSnapshotPayload(createSession(), {
      runtime_metrics: {
        status: "ready",
        dry_run_count: 2,
        observer_only: true,
        nested: { state: "idle" },
      },
      voice: {
        route: "artifact",
        rtf: 0.43,
      },
    });

    expect(payload.diagnostics).toEqual({
      runtime_metrics: {
        status: "ready",
        dry_run_count: 2,
        observer_only: true,
        nested: { state: "idle" },
      },
      voice: {
        route: "artifact",
        rtf: 0.43,
      },
    });
  });

  it("reports unsafe transcript fields and omits them from sanitized diagnostics", () => {
    const result = sanitizeDebugSnapshotDiagnostics({
      micro_response: {
        allowed_count: 1,
        raw_transcript: "private speech",
        transcript: "private transcript",
        raw_user_text: "private user text",
      },
    });

    expect(result.ok).toBe(false);
    expect(result.issues.map((entry) => entry.reason)).toEqual(
      expect.arrayContaining(["forbidden_key"]),
    );
    expect(result.diagnostics).toEqual({
      micro_response: { allowed_count: 1 },
    });
    expect(JSON.stringify(result.diagnostics)).not.toContain("private");
  });

  it("reports unsafe audio payload fields and omits them from sanitized diagnostics", () => {
    const result = sanitizeDebugSnapshotDiagnostics({
      voice: {
        safe_label: "no playback",
        audio_base64: "AAECAwQ=",
        base64_audio: "AAECAwQ=",
        raw_audio: "pcm bytes",
        audio_bytes: [1, 2, 3],
        local_audio_path: "safe-looking/path.wav",
      },
    });

    expect(result.ok).toBe(false);
    expect(result.diagnostics).toEqual({
      voice: { safe_label: "no playback" },
    });
    const serialized = JSON.stringify(result.diagnostics);
    expect(serialized).not.toContain("audio_base64");
    expect(serialized).not.toContain("base64_audio");
    expect(serialized).not.toContain("raw_audio");
    expect(serialized).not.toContain("audio_bytes");
    expect(serialized).not.toContain("local_audio_path");
  });

  it("reports OPC-local paths and reference-audio markers in values", () => {
    const result = sanitizeDebugSnapshotDiagnostics({
      voice: {
        safe_label: "synthetic summary",
        artifact_path: "/data/joi-voice-lab/assets/private.wav",
        prompt_note: "prompt_wav=reference_audio.wav",
        reference_note: "reference_audio should not appear",
      },
    });

    expect(result.ok).toBe(false);
    expect(result.issues.map((entry) => entry.reason)).toEqual(
      expect.arrayContaining(["forbidden_value"]),
    );
    expect(result.diagnostics).toEqual({
      voice: { safe_label: "synthetic summary" },
    });
    const serialized = JSON.stringify(result.diagnostics);
    expect(serialized).not.toContain("/data/joi-voice-lab/");
    expect(serialized).not.toContain("prompt_wav");
    expect(serialized).not.toContain("reference_audio");
  });

  it("rejects invalid namespaces without widening diagnostics", () => {
    const result = validateDebugSnapshotDiagnostics({
      MicroResponse: { count: 1 },
      "runtime-metrics": { count: 2 },
      runtime_metrics: { count: 3 },
    });

    expect(result.ok).toBe(false);
    expect(result.diagnostics).toEqual({ runtime_metrics: { count: 3 } });
    expect(result.issues.map((entry) => entry.reason)).toEqual(
      expect.arrayContaining(["invalid_namespace"]),
    );
  });

  it("does not mutate caller diagnostics while sanitizing", () => {
    const diagnostics = {
      voice: {
        safe_label: "ok",
        raw_audio: "unsafe",
      },
    };

    const result = sanitizeDebugSnapshotDiagnostics(diagnostics);

    expect(result.diagnostics).toEqual({ voice: { safe_label: "ok" } });
    expect(diagnostics.voice.raw_audio).toBe("unsafe");
  });

  it("keeps SessionRecord unpolluted by debug extension fields", () => {
    const payload = createDebugSnapshotPayload(createSession(), {
      micro_response: { dry_run_count: 0 },
    });

    expect(payload.diagnostics).toHaveProperty("micro_response");
    expect(payload.session).not.toHaveProperty("micro_response");
    expect(payload.session).not.toHaveProperty("diagnostics");
    expect(payload.session).not.toHaveProperty("debug_extensions");
  });

  it("does not include a micro-response summary by default", () => {
    const serialized = JSON.stringify(createDebugSnapshotPayload(createSession()));

    expect(serialized).not.toContain("micro_response");
    expect(serialized).not.toContain("runtime_export");
    expect(serialized).not.toContain("dry_run_only");
  });

  it("keeps ClientMessage debug_snapshot request closed and adds no WebSocket message type", () => {
    const body = readSource("src/types.ts");
    const protocol = readSource("src/websocket/protocol.ts");

    expect(body).toContain('type: "debug_snapshot"');
    expect(body).toContain("payload?: Record<string, never>");
    expect(protocol).toContain("payload: z.object({}).optional()");
    expect(body).not.toContain('type: "debug_diagnostics"');
    expect(body).not.toContain('type: "debug_extensions"');
  });

  it("routes snapshot construction through the debug snapshot helper", () => {
    const body = readSource("src/orchestrator/duplexOrchestrator.ts");

    expect(body).toContain("createDebugSnapshotPayload");
    expect(body).toContain("getSnapshot(sessionId: string, diagnostics?: DebugSnapshotDiagnostics)");
  });
});
