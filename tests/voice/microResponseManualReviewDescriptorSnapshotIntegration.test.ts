import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { DebugSnapshotDiagnostics } from "../../src/debug/debugSnapshot.js";
import type { ServerMessage } from "../../src/types.js";
import { EventBus } from "../../src/utils/events.js";
import {
  createMicroResponseManualReviewDescriptorDiagnostics,
  MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE,
  MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE,
  MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY,
  MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENV_GATE,
  MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE,
  MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE,
} from "../../src/voice/microResponseManualReviewDescriptorSource.js";
import {
  MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE,
} from "../../src/voice/microResponseDebugSnapshotSinkSummarySource.js";

const repoRoot = resolve(__dirname, "../..");

const MANUAL_REVIEW_ENV_KEYS = [
  MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENV_GATE,
  MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE,
  MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE,
  MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE,
  MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE,
  "JOI_MICRO_RESPONSE_PLAYBACK_ENABLED",
  "JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED",
  "MOCK_LLM_DELAY_MS",
  "FALLBACK_DELAY_MS",
] as const;

const ALL_MANUAL_REVIEW_GATES = {
  [MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENV_GATE]: "true",
  [MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE]: "true",
  [MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE]: "true",
  [MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE]: "true",
  [MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE]: "true",
} as const;

type DebugSnapshotPayloadForTest = {
  session?: Record<string, unknown>;
  diagnostics?: Record<string, unknown>;
};

function setEnv(overrides: Readonly<Record<string, string | undefined>> = {}): void {
  for (const key of MANUAL_REVIEW_ENV_KEYS) delete process.env[key];
  process.env.MOCK_LLM_DELAY_MS = "1";
  process.env.FALLBACK_DELAY_MS = "5000";
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function restoreEnv(snapshot: Readonly<Record<string, string | undefined>>): void {
  for (const key of MANUAL_REVIEW_ENV_KEYS) {
    const value = snapshot[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function makeFixture(sessionId = "10j-manual-review-descriptor-session"): {
  readonly sessionId: string;
  readonly sent: ServerMessage[];
  readonly orchestrator: DuplexOrchestrator;
} {
  const bus = new EventBus();
  const sessions = new SessionManager();
  const sent: ServerMessage[] = [];
  const orchestrator = new DuplexOrchestrator(
    bus,
    sessions,
    (message) => sent.push(message),
  );
  orchestrator.startSession(sessionId, "dev");
  return { sessionId, sent, orchestrator };
}

function snapshotPayload(snapshot: ServerMessage): DebugSnapshotPayloadForTest {
  expect(snapshot.type).toBe("debug_snapshot");
  return snapshot.payload as DebugSnapshotPayloadForTest;
}

function readRepoFile(path: string): string {
  return readFileSync(resolve(repoRoot, path), "utf8");
}

function playbackDescriptorResult(overrides: Record<string, unknown> = {}) {
  return {
    version: "micro-response-dev-only-manual-playback-adapter-v1",
    status: "available",
    descriptor: {
      status: "available",
      assetId: "micro_ack_zh_soft_001",
      registryId: "micro_ack_zh_soft_001",
      label: "acknowledgement safe label",
      category: "acknowledgement",
      durationMs: 720,
      audioSha256Prefix: "abc12345",
      playbackUrl: "/audio/tts-audio/micro_response_dev/micro_ack_zh_soft_001.wav",
      routeKind: "existing-tts-audio-transport",
      devOnly: true,
      manualOnly: true,
      clientVisibleAudio: true,
      generatedAudio: false,
      runtimeTriggered: false,
      playbackStarted: false,
      audioRead: false,
      audioCopied: false,
      audioGenerated: false,
    },
    ...overrides,
  };
}

function reviewAssetStagingResult(overrides: Record<string, unknown> = {}) {
  return {
    version: "micro-response-review-asset-staging-v1",
    status: "staged",
    assetId: "micro_ack_zh_soft_001",
    stageable: true,
    safeAsset: {
      registryId: "micro_ack_zh_soft_001",
      assetId: "micro_ack_zh_soft_001",
      category: "acknowledgement",
      label: "acknowledgement safe label",
      durationMs: 720,
      audioSha256Prefix: "abc12345",
    },
    audioRead: false,
    audioCopied: false,
    audioGenerated: false,
    runtimeTriggered: false,
    playbackStarted: false,
    clientEventEmitted: false,
    ...overrides,
  };
}

function fileStagingResult(overrides: Record<string, unknown> = {}) {
  return {
    version: "micro-response-review-asset-file-staging-v1",
    status: "staged",
    registryId: "micro_ack_zh_soft_001",
    staged: true,
    safeDescriptor: {
      registryId: "micro_ack_zh_soft_001",
      stagedFileName: "micro_ack_zh_soft_001.wav",
      playbackUrl: "/audio/tts-audio/micro_response_dev/micro_ack_zh_soft_001.wav",
      routeKind: "existing-tts-audio-transport",
      devOnly: true,
      manualOnly: true,
      clientVisibleAudio: true,
      runtimeTriggered: false,
      playbackStarted: false,
      audioGenerated: false,
      generatedAudio: false,
      bytes: 2048,
      stagedAtMs: 1780000000000,
    },
    sourcePathExposed: false,
    destinationPathExposed: false,
    rawPathExposed: false,
    fileCopied: true,
    audioGenerated: false,
    runtimeTriggered: false,
    playbackStarted: false,
    clientEventEmitted: false,
    ...overrides,
  };
}

function readyDescriptorDiagnostics(): DebugSnapshotDiagnostics {
  const diagnostics = createMicroResponseManualReviewDescriptorDiagnostics({
    env: ALL_MANUAL_REVIEW_GATES,
    playbackDescriptorResult: playbackDescriptorResult(),
    reviewAssetStagingResult: reviewAssetStagingResult(),
    fileStagingResult: fileStagingResult(),
  });

  expect(diagnostics.ok).toBe(true);
  expect(diagnostics.value).not.toBeNull();
  return diagnostics.value as DebugSnapshotDiagnostics;
}

function manualReviewDescriptor(payload: DebugSnapshotPayloadForTest): Record<string, unknown> | undefined {
  return payload.diagnostics?.[MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY] as
    | Record<string, unknown>
    | undefined;
}

describe("manual review descriptor snapshot integration (DEC-110)", () => {
  let previousEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    previousEnv = Object.fromEntries(MANUAL_REVIEW_ENV_KEYS.map((key) => [key, process.env[key]]));
    setEnv({});
  });

  afterEach(() => {
    restoreEnv(previousEnv);
    previousEnv = {};
  });

  it("keeps existing snapshot diagnostics unchanged when all manual review gates are off", () => {
    const fixture = makeFixture("10j-gates-off");
    const callerDiagnostics = {
      runtime_metrics: {
        status: "ok",
        source: "test-only",
      },
    } satisfies DebugSnapshotDiagnostics;

    const snapshot = fixture.orchestrator.getSnapshot("10j-gates-off", callerDiagnostics);
    const payload = snapshotPayload(snapshot);

    expect(payload.diagnostics?.runtime_metrics).toEqual(callerDiagnostics.runtime_metrics);
    expect(manualReviewDescriptor(payload)).toBeUndefined();
    expect(JSON.stringify(payload.session)).not.toContain(MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY);
  });

  it("attaches a safe absent descriptor when all gates are enabled but no staged source input exists", () => {
    setEnv(ALL_MANUAL_REVIEW_GATES);
    const fixture = makeFixture("10j-no-staged-source");

    const snapshot = fixture.orchestrator.getSnapshot("10j-no-staged-source");
    const payload = snapshotPayload(snapshot);
    const descriptor = manualReviewDescriptor(payload);

    expect(descriptor).toMatchObject({
      status: "absent",
      staged: false,
      safeDescriptor: null,
      devOnly: true,
      manualOnly: true,
      clientVisibleAudio: true,
      generatedAudio: false,
      runtimeTriggered: false,
      playbackStarted: false,
      audioRead: false,
      audioCopied: false,
      audioGenerated: false,
      stagingTriggered: false,
      fileStagingTriggered: false,
      clientEventEmitted: false,
    });
    expect(JSON.stringify(descriptor)).not.toContain("/data/joi-voice-lab");
  });

  it("attaches an already-safe 10H ready descriptor only under debug snapshot diagnostics", () => {
    setEnv(ALL_MANUAL_REVIEW_GATES);
    const fixture = makeFixture("10j-ready-source");
    const sourceDiagnostics = readyDescriptorDiagnostics();
    const before = JSON.stringify(sourceDiagnostics);

    const snapshot = fixture.orchestrator.getSnapshot("10j-ready-source", sourceDiagnostics);
    const payload = snapshotPayload(snapshot);
    const descriptor = manualReviewDescriptor(payload);
    const serializedPayload = JSON.stringify(payload);

    expect(descriptor).toMatchObject({
      status: "ready",
      staged: true,
      assetId: "micro_ack_zh_soft_001",
      registryId: "micro_ack_zh_soft_001",
      devOnly: true,
      manualOnly: true,
      clientVisibleAudio: true,
      generatedAudio: false,
      runtimeTriggered: false,
      playbackStarted: false,
      audioRead: false,
      audioCopied: false,
      audioGenerated: false,
      stagingTriggered: false,
      fileStagingTriggered: false,
      clientEventEmitted: false,
    });
    expect((descriptor?.safeDescriptor as Record<string, unknown> | undefined)?.playbackUrl).toBe(
      "/audio/tts-audio/micro_response_dev/micro_ack_zh_soft_001.wav",
    );
    expect(JSON.stringify(sourceDiagnostics)).toBe(before);
    expect(JSON.stringify(payload.session)).not.toContain(MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY);
    expect(serializedPayload).not.toContain("rawSourcePath");
    expect(serializedPayload).not.toContain("rawDestinationPath");
    expect(serializedPayload).not.toContain("/data/joi-voice-lab");
    expect(serializedPayload).not.toContain("secret transcript");
  });

  it("removes unsafe descriptor input and does not leak raw paths or transcripts", () => {
    setEnv(ALL_MANUAL_REVIEW_GATES);
    const fixture = makeFixture("10j-unsafe-input");
    const unsafeDiagnostics = {
      [MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY]: {
        version: "not-the-10h-source",
        descriptorType: "micro_response_manual_review_descriptor",
        status: "ready",
        rawSourcePath: "/data/joi-voice-lab/assets/private.wav",
        rawDestinationPath: "artifacts/tts-audio/micro_response_dev/private.wav",
        transcript: "secret transcript",
      },
    } satisfies DebugSnapshotDiagnostics;

    const snapshot = fixture.orchestrator.getSnapshot("10j-unsafe-input", unsafeDiagnostics);
    const payload = snapshotPayload(snapshot);
    const descriptor = manualReviewDescriptor(payload);
    const serializedPayload = JSON.stringify(payload);

    expect(descriptor?.status).toBe("absent");
    expect(descriptor?.safeDescriptor).toBeNull();
    expect(serializedPayload).not.toContain("private.wav");
    expect(serializedPayload).not.toContain("rawSourcePath");
    expect(serializedPayload).not.toContain("rawDestinationPath");
    expect(serializedPayload).not.toContain("secret transcript");
    expect(serializedPayload).not.toContain("/data/joi-voice-lab");
  });

  it("keeps the existing micro-response dry-run summary diagnostics namespace untouched", () => {
    setEnv({
      ...ALL_MANUAL_REVIEW_GATES,
      JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED: "true",
    });
    const fixture = makeFixture("10j-summary-unchanged");
    const callerDiagnostics = {
      [MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE]: {
        status: "summary_available",
        source: "existing-test-summary",
        record_count: 1,
      },
    } satisfies DebugSnapshotDiagnostics;

    const snapshot = fixture.orchestrator.getSnapshot("10j-summary-unchanged", callerDiagnostics);
    const payload = snapshotPayload(snapshot);

    expect(payload.diagnostics?.[MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE]).toEqual(
      callerDiagnostics[MICRO_RESPONSE_DEBUG_SNAPSHOT_SINK_SUMMARY_DIAGNOSTICS_NAMESPACE],
    );
    expect(manualReviewDescriptor(payload)?.status).toBe("absent");
  });

  it("does not modify endpoint, WebSocket, provider, public UI, staging, playback, audio, or OPC surfaces", () => {
    const orchestratorSource = readRepoFile("src/orchestrator/duplexOrchestrator.ts");
    const getSnapshotStart = orchestratorSource.indexOf("  getSnapshot(");
    const getSnapshotEnd = orchestratorSource.indexOf("  private handleTurnActions", getSnapshotStart);
    const getSnapshotSource = orchestratorSource.slice(getSnapshotStart, getSnapshotEnd);
    const protocolSource = readRepoFile("src/websocket/protocol.ts");
    const typesSource = readRepoFile("src/types.ts");
    const publicSource = readRepoFile("public/debug-console-micro-response-manual-review-observer.js");

    expect(getSnapshotStart).toBeGreaterThanOrEqual(0);
    expect(getSnapshotEnd).toBeGreaterThan(getSnapshotStart);
    expect(getSnapshotSource).not.toContain("stageMicroResponseReviewAssetFile");
    expect(getSnapshotSource).not.toContain("stageMicroResponseReviewAsset(");
    expect(getSnapshotSource).not.toContain("createMicroResponseDevOnlyManualPlaybackDescriptor(");
    expect(getSnapshotSource).not.toContain("runMicroResponseRuntimeLiveHookCoordinator");
    expect(getSnapshotSource).not.toContain("streamSpeak");
    expect(getSnapshotSource).not.toContain("copyFile");
    expect(getSnapshotSource).not.toContain("readFile");
    expect(getSnapshotSource).not.toContain("new Audio");
    expect(getSnapshotSource).not.toContain("createElement");
    expect(getSnapshotSource).not.toContain("fetch(");
    expect(getSnapshotSource).not.toContain("/data/joi-voice-lab");
    expect(protocolSource).toContain("payload: z.object({}).optional()");
    expect(typesSource).toContain('type: "debug_snapshot"');
    expect(publicSource).toContain(MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY);
  });
});
