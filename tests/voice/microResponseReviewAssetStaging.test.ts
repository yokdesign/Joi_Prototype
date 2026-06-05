import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

import {
  MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE,
  MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE,
  createMicroResponseDevOnlyManualPlaybackDescriptor,
} from "../../src/voice/microResponseDevOnlyManualPlaybackAdapter.js";
import { parseMicroResponseAssetRegistry } from "../../src/voice/microResponseAssetRegistry.js";
import {
  MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE,
  MICRO_RESPONSE_REVIEW_ASSET_STAGING_VERSION,
  createMicroResponseReviewAssetStaging,
  resolveMicroResponseReviewAssetStagingGate,
  stageMicroResponseReviewAsset,
} from "../../src/voice/microResponseReviewAssetStaging.js";
import type { MicroResponseAssetRegistry } from "../../src/voice/microResponseAssetRegistry.js";

const STAGING_ENABLED_ENV = {
  [MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE]: "true",
} as const;

const PLAYBACK_ENABLED_ENV = {
  [MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE]: "true",
  [MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE]: "true",
} as const;

const SAFE_ACK_SUMMARY = {
  registryId: "micro_ack_zh_soft_001",
  assetId: "micro_ack_zh_soft_001",
  category: "acknowledgement",
  label: "acknowledgement candidate",
  registryStatus: "registry_candidate",
  ownerStatus: "OWNER_ACCEPTED_CANDIDATE",
  tier: "tier_a_metadata_candidate",
  sourceStatus: "pass_pending_owner",
  durationMs: 600,
  audioSha256: "90255b4dd7b4227b6069caaf78fe627fd4b6aa3b691f7ec098b4499b59d71bb5",
} as const;

function loadLiveRegistry(): MicroResponseAssetRegistry {
  const raw = readFileSync(new URL("../../Docs/Voice_Assets/micro_response_asset_registry.v0.json", import.meta.url), "utf8");
  return parseMicroResponseAssetRegistry(JSON.parse(raw));
}

function liveEntry(registryId = "micro_ack_zh_soft_001") {
  const registry = loadLiveRegistry();
  const entry = registry.entries.find((item) => item.registry_id === registryId);
  if (!entry) {
    throw new Error(`Missing live registry entry: ${registryId}`);
  }
  return entry;
}

function options(overrides: Record<string, unknown> = {}) {
  return {
    envLike: STAGING_ENABLED_ENV,
    approvedAssetIds: ["micro_ack_zh_soft_001"],
    ownerAcceptedAssetIds: ["micro_ack_zh_soft_001"],
    retainedAssetIds: ["micro_ack_zh_soft_001"],
    reviewAuthorizedAssetIds: ["micro_ack_zh_soft_001"],
    ...overrides,
  };
}

function request(overrides: Record<string, unknown> = {}) {
  return {
    assetId: "micro_ack_zh_soft_001",
    registryEntry: SAFE_ACK_SUMMARY,
    mode: "dev",
    manual: true,
    ...overrides,
  };
}

describe("microResponseReviewAssetStaging", () => {
  it("keeps staging versioned and default-off behind a literal true gate", () => {
    expect(MICRO_RESPONSE_REVIEW_ASSET_STAGING_VERSION).toBe("micro-response-review-asset-staging-v1");
    expect(resolveMicroResponseReviewAssetStagingGate({}).enabled).toBe(false);
    expect(resolveMicroResponseReviewAssetStagingGate({ [MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE]: "1" }).enabled).toBe(false);
    expect(resolveMicroResponseReviewAssetStagingGate(STAGING_ENABLED_ENV).enabled).toBe(true);

    const result = stageMicroResponseReviewAsset(request(), options({ envLike: {} }));
    expect(result.status).toBe("disabled");
    expect(result.stageable).toBe(false);
    expect(result.safeAsset).toBeNull();
  });

  it("blocks non-dev and non-manual attempts before staging", () => {
    expect(stageMicroResponseReviewAsset(request({ mode: "runtime" }), options()).status).toBe("blocked_not_dev");
    expect(stageMicroResponseReviewAsset(request({ manual: false }), options()).status).toBe("blocked_not_manual");
    expect(stageMicroResponseReviewAsset(request({ manual: undefined }), options()).status).toBe("blocked_not_manual");
  });

  it("blocks unknown assets and does not infer approval from a registry-like object alone", () => {
    expect(
      stageMicroResponseReviewAsset(
        request({ assetId: "micro_missing_999", registryEntry: { ...SAFE_ACK_SUMMARY, registryId: "micro_missing_999" } }),
        options({ approvedAssetIds: ["micro_missing_999"], ownerAcceptedAssetIds: ["micro_missing_999"], retainedAssetIds: ["micro_missing_999"], reviewAuthorizedAssetIds: ["micro_missing_999"] }),
      ).status,
    ).toBe("blocked_unknown_asset");

    expect(stageMicroResponseReviewAsset(request(), options({ approvedAssetIds: [] })).status).toBe("blocked_unapproved_asset");
  });

  it("requires explicit Owner acceptance, retention, and review authorization before staging", () => {
    expect(stageMicroResponseReviewAsset(request(), options({ ownerAcceptedAssetIds: [] })).status).toBe(
      "blocked_missing_owner_acceptance",
    );
    expect(stageMicroResponseReviewAsset(request(), options({ retainedAssetIds: [] })).status).toBe("blocked_not_retained");
    expect(stageMicroResponseReviewAsset(request(), options({ reviewAuthorizedAssetIds: [] })).status).toBe(
      "blocked_not_review_authorized",
    );
  });

  it("blocks rejected, deferred, runtime-enabled, or client-visible registry states", () => {
    const cases = [
      { registryStatus: "rejected_owner_problem" },
      { registryStatus: "deferred" },
      { ownerStatus: "REJECTED_OWNER_LISTENING_PROBLEM" },
      { runtime_enabled: true },
      { client_visible: true },
    ];

    for (const unsafeEntry of cases) {
      expect(
        stageMicroResponseReviewAsset(request({ registryEntry: { ...SAFE_ACK_SUMMARY, ...unsafeEntry } }), options()).status,
      ).toBe("blocked_unapproved_registry_state");
    }
  });

  it("blocks raw live registry entries because they carry OPC evidence paths and generation metadata", () => {
    const result = stageMicroResponseReviewAsset(
      request({ registryEntry: liveEntry("micro_ack_zh_soft_001") }),
      options(),
    );
    const serialized = JSON.stringify(result);

    expect(result.status).toBe("blocked_forbidden_path");
    expect(result.safeAsset).toBeNull();
    expect(serialized).not.toContain("local_audio_path");
    expect(serialized).not.toContain(["/data", "joi-voice-lab"].join("/"));
  });

  it("blocks forbidden local path, raw text, transcript, prompt, and payload metadata", () => {
    const forbiddenPath = ["/data", "joi-voice-lab", "assets", "micro-response", "x.wav"].join("/");
    const cases = [
      { local_audio_path: forbiddenPath, expected: "blocked_forbidden_path" },
      { path: forbiddenPath, expected: "blocked_forbidden_path" },
      { transcript: "raw transcript must not be staged", expected: "blocked_unsafe_metadata" },
      { text: "raw text must not be staged", expected: "blocked_unsafe_metadata" },
      { prompt: "prompt metadata must not be staged", expected: "blocked_unsafe_metadata" },
      { clientMessage: { type: "debug_snapshot" }, expected: "blocked_unsafe_metadata" },
      { serverMessage: { type: "turn_finished" }, expected: "blocked_unsafe_metadata" },
      { sessionPayload: { anything: true }, expected: "blocked_unsafe_metadata" },
      { audio_bytes: "AAAA", expected: "blocked_unsafe_metadata" },
      { audioBase64: "AAAA", expected: "blocked_unsafe_metadata" },
    ];

    for (const item of cases) {
      expect(
        stageMicroResponseReviewAsset(
          request({ registryEntry: { ...SAFE_ACK_SUMMARY, ...item } }),
          options(),
        ).status,
        JSON.stringify(item),
      ).toBe(item.expected);
    }
  });

  it("blocks metadata that implies provider, OPC, TTS, inference, prompt_wav, or copy work", () => {
    const cases = [
      { provider: "OPC A1 localhost service" },
      { generationRoute: "CosyVoice3 synthesis route" },
      { requestedOperation: "tts" },
      { requestedOperation: "inference" },
      { requestedOperation: "copy_audio" },
      { requestedOperation: "prompt_wav" },
    ];

    for (const unsafeEntry of cases) {
      expect(
        stageMicroResponseReviewAsset(request({ registryEntry: { ...SAFE_ACK_SUMMARY, ...unsafeEntry } }), options()).status,
      ).toBe("blocked_generation_required");
    }
  });

  it("stages only sanitized, explicitly authorized metadata and strips nonessential evidence", () => {
    const result = stageMicroResponseReviewAsset(request(), options());
    const serialized = JSON.stringify(result);

    expect(result).toMatchObject({
      status: "staged",
      stageable: true,
      audioRead: false,
      audioCopied: false,
      audioGenerated: false,
      runtimeTriggered: false,
      playbackStarted: false,
      clientEventEmitted: false,
      safeAsset: {
        registryId: "micro_ack_zh_soft_001",
        assetId: "micro_ack_zh_soft_001",
        category: "acknowledgement",
        durationMs: 600,
        audioSha256Prefix: "90255b4dd7b4",
      },
    });
    expect(serialized).not.toContain("90255b4dd7b4227b6069caaf78fe627fd4b6aa3b691f7ec098b4499b59d71bb5");
    expect(serialized).not.toContain("local_audio_path");
    expect(serialized).not.toContain("prompt_wav");
  });

  it("does not mutate staging input and keeps instances explicit", () => {
    const input = request();
    const before = JSON.stringify(input);
    const staging = createMicroResponseReviewAssetStaging(options());

    const first = staging.stageAsset(input);
    const second = stageMicroResponseReviewAsset(input, options());

    expect(first.status).toBe("staged");
    expect(second.status).toBe("staged");
    expect(JSON.stringify(input)).toBe(before);
  });

  it("provides a safe staged id that the 10C descriptor adapter can consume without route or schema changes", () => {
    const staged = stageMicroResponseReviewAsset(request(), options());
    expect(staged.status).toBe("staged");
    if (staged.status !== "staged" || !staged.safeAsset) {
      throw new Error("Expected staged safe asset");
    }

    const descriptor = createMicroResponseDevOnlyManualPlaybackDescriptor(
      {
        assetId: staged.safeAsset.registryId,
        mode: "dev",
        manual: true,
      },
      {
        registry: loadLiveRegistry(),
        approvedAssetIds: [staged.safeAsset.registryId],
        envLike: PLAYBACK_ENABLED_ENV,
      },
    );

    expect(descriptor.status).toBe("available");
    if (descriptor.status !== "available") {
      throw new Error(`Expected available 10C descriptor, got ${descriptor.status}`);
    }
    expect(descriptor.descriptor.playbackUrl).toBe("/audio/tts-audio/micro_response_dev/micro_ack_zh_soft_001.wav");
  });

  it("keeps the staging module disconnected from endpoints, WebSocket, providers, runtime playback, and audio I/O", async () => {
    const moduleSource = await readFile(
      new URL("../../src/voice/microResponseReviewAssetStaging.ts", import.meta.url),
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
      "CosyVoiceTtsProvider",
      "DuplexOrchestrator",
      "ClientMessage",
      "ServerMessage",
      "WebSocket",
      "document.createElement",
      "new Audio",
      "/audio/micro-response",
      "/data/joi-voice-lab",
      "8897",
    ]) {
      expect(moduleSource).not.toContain(forbidden);
    }

    expect(providerInterface).not.toContain("MicroResponseReviewAssetStaging");
    expect(protocolSource).not.toContain("micro_response_review_asset");
    expect(serverSource).not.toContain("/api/micro-response");
  });
});
