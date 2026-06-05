import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

import {
  MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE,
  MICRO_RESPONSE_DEV_ONLY_MANUAL_PLAYBACK_ADAPTER_VERSION,
  MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_PLAYBACK_RESERVED_ENV_GATE,
  createMicroResponseDevOnlyManualPlaybackAdapter,
  createMicroResponseDevOnlyManualPlaybackDescriptor,
  resolveMicroResponseDevOnlyManualPlaybackGates,
} from "../../src/voice/microResponseDevOnlyManualPlaybackAdapter.js";
import { parseMicroResponseAssetRegistry } from "../../src/voice/microResponseAssetRegistry.js";
import type { MicroResponseAssetRegistry } from "../../src/voice/microResponseAssetRegistry.js";
import type {
  MicroResponseDevOnlyManualPlaybackDescriptor,
  MicroResponseDevOnlyManualPlaybackResult,
} from "../../src/voice/microResponseDevOnlyManualPlaybackAdapter.js";

const ENABLED_ENV = {
  [MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE]: "true",
  [MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE]: "true",
} as const;

function loadLiveRegistry(): MicroResponseAssetRegistry {
  const raw = readFileSync(new URL("../../Docs/Voice_Assets/micro_response_asset_registry.v0.json", import.meta.url), "utf8");
  return parseMicroResponseAssetRegistry(JSON.parse(raw));
}

function request(overrides: Record<string, unknown> = {}) {
  return {
    assetId: "micro_ack_zh_soft_001",
    mode: "dev",
    manual: true,
    ...overrides,
  };
}

function options(overrides: Record<string, unknown> = {}) {
  return {
    registry: loadLiveRegistry(),
    approvedAssetIds: ["micro_ack_zh_soft_001"],
    envLike: ENABLED_ENV,
    ...overrides,
  };
}

function expectAvailable(result: MicroResponseDevOnlyManualPlaybackResult): MicroResponseDevOnlyManualPlaybackDescriptor {
  expect(result.status).toBe("available");
  if (result.status !== "available") {
    throw new Error(`Expected available descriptor, got ${result.status}`);
  }
  expect(result.descriptor).not.toBeNull();
  return result.descriptor;
}

describe("microResponseDevOnlyManualPlaybackAdapter", () => {
  it("keeps the adapter version explicit and gates default-off", () => {
    expect(MICRO_RESPONSE_DEV_ONLY_MANUAL_PLAYBACK_ADAPTER_VERSION).toBe(
      "micro-response-dev-only-manual-playback-adapter-v1",
    );

    const gates = resolveMicroResponseDevOnlyManualPlaybackGates({});
    expect(gates.dev_only_playback.enabled).toBe(false);
    expect(gates.client_visible_audio.enabled).toBe(false);
    expect(gates.runtime_playback_reserved.enabled).toBe(false);

    const result = createMicroResponseDevOnlyManualPlaybackDescriptor(request(), {
      registry: loadLiveRegistry(),
      approvedAssetIds: ["micro_ack_zh_soft_001"],
      envLike: {},
    });
    expect(result.status).toBe("disabled");
    expect(result.descriptor).toBeNull();
  });

  it("stays disabled unless the dev-only playback gate is literal true", () => {
    const result = createMicroResponseDevOnlyManualPlaybackDescriptor(request(), {
      registry: loadLiveRegistry(),
      approvedAssetIds: ["micro_ack_zh_soft_001"],
      envLike: {
        [MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE]: "true",
      },
    });

    expect(result.status).toBe("disabled");
    expect(result.disabled_reasons).toContain("dev_only_playback_gate_off");
  });

  it("stays disabled unless the client-visible audio gate is literal true", () => {
    const result = createMicroResponseDevOnlyManualPlaybackDescriptor(request(), {
      registry: loadLiveRegistry(),
      approvedAssetIds: ["micro_ack_zh_soft_001"],
      envLike: {
        [MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE]: "true",
      },
    });

    expect(result.status).toBe("disabled");
    expect(result.disabled_reasons).toContain("client_visible_audio_gate_off");
  });

  it("does not require the reserved runtime playback gate for dev-only manual descriptor creation", () => {
    const reservedOff = createMicroResponseDevOnlyManualPlaybackDescriptor(request(), options({
      envLike: {
        ...ENABLED_ENV,
        [MICRO_RESPONSE_RUNTIME_PLAYBACK_RESERVED_ENV_GATE]: "false",
      },
    }));
    const reservedAbsent = createMicroResponseDevOnlyManualPlaybackDescriptor(request(), options());

    expectAvailable(reservedOff);
    expectAvailable(reservedAbsent);
    expect(reservedOff.gates.runtime_playback_reserved.enabled).toBe(false);
  });

  it("blocks non-dev mode and runtime-triggered requests before descriptor creation", () => {
    expect(createMicroResponseDevOnlyManualPlaybackDescriptor(request({ mode: "runtime" }), options()).status).toBe(
      "blocked_not_dev",
    );
    expect(
      createMicroResponseDevOnlyManualPlaybackDescriptor(request({ runtimeTriggered: true }), options()).status,
    ).toBe("blocked_runtime_triggered");
  });

  it("blocks missing manual intent", () => {
    expect(createMicroResponseDevOnlyManualPlaybackDescriptor(request({ manual: false }), options()).status).toBe(
      "blocked_not_manual",
    );
    expect(createMicroResponseDevOnlyManualPlaybackDescriptor(request({ manual: undefined }), options()).status).toBe(
      "blocked_not_manual",
    );
  });

  it("blocks unknown and known-but-unapproved asset ids", () => {
    expect(createMicroResponseDevOnlyManualPlaybackDescriptor(request({ assetId: "micro_missing_999" }), options()).status).toBe(
      "blocked_unknown_asset",
    );
    expect(
      createMicroResponseDevOnlyManualPlaybackDescriptor(
        request({ assetId: "micro_presence_zh_soft_002" }),
        options({ approvedAssetIds: ["micro_ack_zh_soft_001"] }),
      ).status,
    ).toBe("blocked_unapproved_asset");
  });

  it("blocks requests that imply generation, copying, provider use, or inference", () => {
    for (const requestedOperation of ["generate", "synthesize", "copy_audio", "provider", "opc", "tts", "inference"]) {
      const result = createMicroResponseDevOnlyManualPlaybackDescriptor(
        request({ requestedOperation }),
        options(),
      );
      expect(result.status, requestedOperation).toBe("blocked_generation_forbidden");
      expect(result.descriptor).toBeNull();
    }
  });

  it("creates a safe descriptor for an explicit approved asset without triggering playback", () => {
    const descriptor = expectAvailable(createMicroResponseDevOnlyManualPlaybackDescriptor(request(), options()));

    expect(descriptor).toMatchObject({
      status: "available",
      assetId: "micro_ack_zh_soft_001",
      label: "嗯。",
      category: "acknowledgement",
      routeKind: "existing-tts-audio-transport",
      playbackUrl: "/audio/tts-audio/micro_response_dev/micro_ack_zh_soft_001.wav",
      devOnly: true,
      manualOnly: true,
      clientVisibleAudio: true,
      generatedAudio: false,
      runtimeTriggered: false,
      playbackStarted: false,
      audioRead: false,
      audioCopied: false,
      audioGenerated: false,
    });
    expect(descriptor.durationMs).toBe(600);
    expect(descriptor.audioSha256Prefix).toBe("90255b4dd7b4");
  });

  it("does not expose raw file paths, local audio paths, audio bytes, transcripts, or payload blobs", () => {
    const descriptor = expectAvailable(createMicroResponseDevOnlyManualPlaybackDescriptor(request(), options()));
    const serialized = JSON.stringify(descriptor);

    for (const forbidden of [
      "local_audio_path",
      "/data/joi-voice-lab",
      "raw_audio",
      "audio_bytes",
      "rawTranscript",
      "clientMessage",
      "serverMessage",
      "sessionPayload",
      "providerPayload",
      "08c_r2_ack_zh_soft_001.wav",
    ]) {
      expect(serialized).not.toContain(forbidden);
    }
  });

  it("rejects unsafe route session ids, filenames, path traversal, and protocol injection", () => {
    const cases = [
      options({ routeSessionId: "../micro_response_dev" }),
      options({ routeSessionId: "micro/response" }),
      options({ routeFilenamesByAssetId: { micro_ack_zh_soft_001: "../x.wav" } }),
      options({ routeFilenamesByAssetId: { micro_ack_zh_soft_001: "micro%2fack.wav" } }),
      options({ routeFilenamesByAssetId: { micro_ack_zh_soft_001: "https://example.invalid/x.wav" } }),
      options({ routeFilenamesByAssetId: { micro_ack_zh_soft_001: "micro_ack_zh_soft_001.exe" } }),
      options({ routePrefix: "https://example.invalid/audio/" }),
    ];

    for (const item of cases) {
      expect(createMicroResponseDevOnlyManualPlaybackDescriptor(request(), item).status).toBe("blocked_unsafe_route");
    }
  });

  it("uses explicit adapter instances without hidden global state and does not mutate registry input", () => {
    const registry = loadLiveRegistry();
    const before = JSON.stringify(registry);
    const adapterA = createMicroResponseDevOnlyManualPlaybackAdapter({
      registry,
      approvedAssetIds: ["micro_ack_zh_soft_001"],
      envLike: ENABLED_ENV,
    });
    const adapterB = createMicroResponseDevOnlyManualPlaybackAdapter({
      registry,
      approvedAssetIds: ["micro_presence_zh_soft_002"],
      envLike: ENABLED_ENV,
    });

    expectAvailable(adapterA.createDescriptor(request()));
    expectAvailable(adapterB.createDescriptor(request({ assetId: "micro_presence_zh_soft_002" })));
    expect(JSON.stringify(registry)).toBe(before);
  });

  it("keeps the module pure and disconnected from playback execution, runtime, routes, providers, and transports", async () => {
    const moduleSource = await readFile(
      new URL("../../src/voice/microResponseDevOnlyManualPlaybackAdapter.ts", import.meta.url),
      "utf8",
    );
    const providerInterface = await readFile(new URL("../../src/providers/interfaces.ts", import.meta.url), "utf8");
    const protocolSource = await readFile(new URL("../../src/websocket/protocol.ts", import.meta.url), "utf8");
    const serverSource = await readFile(new URL("../../src/websocket/server.ts", import.meta.url), "utf8");

    for (const forbidden of [
      "node:fs",
      "readFile",
      "writeFile",
      "copyFile",
      "fetch(",
      "CosyVoice",
      "TtsProvider",
      "duplexOrchestrator",
      "ClientMessage",
      "ServerMessage",
      "WebSocket",
      "document.createElement",
      "new Audio",
      "/data/joi-voice-lab",
      "8897",
    ]) {
      expect(moduleSource).not.toContain(forbidden);
    }

    expect(providerInterface).not.toContain("MicroResponseDevOnlyManualPlayback");
    expect(protocolSource).not.toContain("micro_response_playback");
    expect(serverSource).not.toContain("/api/micro-response");
  });
});
