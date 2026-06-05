import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  createMicroResponseManualReviewDescriptorDiagnostics,
  formatMicroResponseManualReviewDescriptor,
  isMicroResponseManualReviewDescriptorSourceEnabled,
  MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY,
  MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENV_GATE,
  MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_VERSION,
  resolveMicroResponseManualReviewDescriptorSourceGates,
  validateMicroResponseManualReviewDescriptorPayload,
} from "../../src/voice/microResponseManualReviewDescriptorSource.js";

const repoRoot = resolve(__dirname, "../..");

const allRequiredGates = {
  JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED: "true",
  JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED: "true",
  JOI_MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENABLED: "true",
  JOI_MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENABLED: "true",
  JOI_MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENABLED: "true",
} as const;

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

function readyInput(overrides: Record<string, unknown> = {}) {
  return {
    env: allRequiredGates,
    playbackDescriptorResult: playbackDescriptorResult(),
    reviewAssetStagingResult: reviewAssetStagingResult(),
    fileStagingResult: fileStagingResult(),
    ...overrides,
  };
}

function codes(result: { readonly issues: readonly { readonly code: string }[] }) {
  return result.issues.map((item) => item.code);
}

describe("micro-response manual review descriptor source", () => {
  it("keeps the source gate default-off and literal true only", () => {
    expect(MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_VERSION).toBe(
      "micro-response-manual-review-descriptor-source-v1",
    );
    expect(MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENV_GATE).toBe(
      "JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED",
    );
    expect(isMicroResponseManualReviewDescriptorSourceEnabled()).toBe(false);
    expect(isMicroResponseManualReviewDescriptorSourceEnabled({
      [MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENV_GATE]: "1",
    })).toBe(false);
    expect(isMicroResponseManualReviewDescriptorSourceEnabled({
      [MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENV_GATE]: "true",
    })).toBe(true);
  });

  it("reports disabled when the source gate is off", () => {
    const result = formatMicroResponseManualReviewDescriptor({
      ...readyInput(),
      env: {
        ...allRequiredGates,
        JOI_MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_SOURCE_ENABLED: "false",
      },
    });

    expect(result).toMatchObject({
      status: "disabled",
      staged: false,
      gateEnabled: false,
      runtimeTriggered: false,
      playbackStarted: false,
      generatedAudio: false,
    });
    expect(result.safeDescriptor).toBeNull();
  });

  it("reports absent when explicitly enabled but source input is missing", () => {
    const result = formatMicroResponseManualReviewDescriptor({ env: allRequiredGates });

    expect(result).toMatchObject({
      status: "absent",
      staged: false,
      gateEnabled: true,
      devOnly: true,
      manualOnly: true,
      clientVisibleAudio: true,
    });
    expect(result.safeDescriptor).toBeNull();
  });

  it("blocks readiness when any required non-playback gate is missing", () => {
    const result = formatMicroResponseManualReviewDescriptor({
      ...readyInput(),
      env: {
        ...allRequiredGates,
        JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED: "false",
      },
    });

    expect(result.status).toBe("blocked_missing_gates");
    expect(result.safeDescriptor).toBeNull();
    expect(result.missingGateEnvVars).toContain("JOI_MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENABLED");
  });

  it("does not require the reserved runtime playback gate", () => {
    const result = formatMicroResponseManualReviewDescriptor({
      ...readyInput(),
      env: {
        ...allRequiredGates,
        JOI_MICRO_RESPONSE_PLAYBACK_ENABLED: "false",
      },
    });

    expect(result.status).toBe("ready");
    expect(result.safeDescriptor?.playbackUrl).toBe(
      "/audio/tts-audio/micro_response_dev/micro_ack_zh_soft_001.wav",
    );
    expect(result.gates.runtime_playback_reserved.required).toBe(false);
  });

  it("requires 10C, 10D, and 10F safe source results before ready", () => {
    expect(formatMicroResponseManualReviewDescriptor({
      ...readyInput(),
      playbackDescriptorResult: { status: "blocked_unknown_asset", descriptor: null },
    }).status).toBe("blocked_not_staged");

    expect(formatMicroResponseManualReviewDescriptor({
      ...readyInput(),
      reviewAssetStagingResult: { status: "blocked_not_retained", safeAsset: null },
    }).status).toBe("blocked_not_staged");

    expect(formatMicroResponseManualReviewDescriptor({
      ...readyInput(),
      fileStagingResult: { status: "blocked_non_wav", safeDescriptor: null },
    }).status).toBe("blocked_not_staged");
  });

  it("emits a ready descriptor using only allowed fields", () => {
    const result = formatMicroResponseManualReviewDescriptor(readyInput());

    expect(result).toMatchObject({
      status: "ready",
      registryId: "micro_ack_zh_soft_001",
      assetId: "micro_ack_zh_soft_001",
      label: "acknowledgement safe label",
      category: "acknowledgement",
      staged: true,
      devOnly: true,
      manualOnly: true,
      clientVisibleAudio: true,
      generatedAudio: false,
      runtimeTriggered: false,
      playbackStarted: false,
      descriptorKey: MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY,
    });
    expect(result.safeDescriptor).toMatchObject({
      registryId: "micro_ack_zh_soft_001",
      stagedFileName: "micro_ack_zh_soft_001.wav",
      playbackUrl: "/audio/tts-audio/micro_response_dev/micro_ack_zh_soft_001.wav",
      devOnly: true,
      manualOnly: true,
      clientVisibleAudio: true,
      runtimeTriggered: false,
      playbackStarted: false,
      audioGenerated: false,
    });
    const text = JSON.stringify(result);
    expect(text).not.toContain("operatorSourcePath");
    expect(text).not.toContain("destinationPath");
    expect(text).not.toContain("/data/joi-voice-lab");
    expect(text).not.toContain("secret transcript");
    expect(Object.keys(result)).not.toContain("rawRegistryMetadata");
  });

  it("rejects raw source and destination path leakage without echoing values", () => {
    const result = formatMicroResponseManualReviewDescriptor({
      ...readyInput(),
      fileStagingResult: {
        ...fileStagingResult(),
        operatorSourcePath: "C:/Users/great/private.wav",
        rawDestinationPath: "artifacts/tts-audio/micro_response_dev/private.wav",
      },
    });

    expect(result.status).toBe("blocked_unsafe_descriptor");
    expect(result.safeDescriptor).toBeNull();
    const text = JSON.stringify(result);
    expect(text).not.toContain("private.wav");
    expect(text).not.toContain("operatorSourcePath");
    expect(text).not.toContain("rawDestinationPath");
  });

  it("rejects forbidden /data and transcript/prompt/message payload markers", () => {
    const result = formatMicroResponseManualReviewDescriptor({
      ...readyInput(),
      reviewAssetStagingResult: {
        ...reviewAssetStagingResult(),
        rawTranscript: "secret transcript should not leave source",
        prompt_text: "hidden prompt",
        ClientMessage: { payload: "bad" },
        session: { payload: "bad" },
        path: "/data/joi-voice-lab/assets/micro-response/x.wav",
      },
    });

    expect(result.status).toBe("blocked_unsafe_descriptor");
    const text = JSON.stringify(result);
    expect(text).not.toContain("secret transcript");
    expect(text).not.toContain("hidden prompt");
    expect(text).not.toContain("/data/joi-voice-lab");
    expect(text).not.toContain("ClientMessage");
    expect(text).not.toContain("session.payload");
  });

  it("blocks unsafe playback URLs", () => {
    const badUrls = [
      "/api/micro-response.wav",
      "/audio/tts-audio/micro_response_dev/../x.wav",
      "/audio/tts-audio/micro_response_dev/%2e%2e/x.wav",
      "https://example.com/x.wav",
      "/audio/tts-audio/micro_response_dev/C:/x.wav",
      "/audio/tts-audio/micro_response_dev/x.mp3",
      "/audio/tts-audio/micro_response_dev/unsafe%2Fname.wav",
      "/audio/tts-audio/micro_response_dev/unsafe\\name.wav",
      "/audio/tts-audio/micro_response_dev/data_joi.wav?x=/data/joi-voice-lab",
    ];

    for (const playbackUrl of badUrls) {
      const result = formatMicroResponseManualReviewDescriptor({
        ...readyInput(),
        fileStagingResult: fileStagingResult({
          safeDescriptor: {
            ...fileStagingResult().safeDescriptor,
            playbackUrl,
          },
        }),
      });
      expect(result.status, playbackUrl).toBe("blocked_invalid_url");
      expect(result.safeDescriptor).toBeNull();
    }
  });

  it("does not mutate input objects", () => {
    const input = readyInput();
    const before = JSON.stringify(input);

    formatMicroResponseManualReviewDescriptor(input);

    expect(JSON.stringify(input)).toBe(before);
  });

  it("creates diagnostics under the 10G renderer key without live integration", () => {
    const diagnostics = createMicroResponseManualReviewDescriptorDiagnostics(readyInput());

    expect(diagnostics.ok).toBe(true);
    expect(diagnostics.status).toBe("attached");
    expect(diagnostics.value).toHaveProperty(MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY);
    expect(diagnostics.value?.[MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY]).toMatchObject({
      status: "ready",
      staged: true,
      runtimeTriggered: false,
      playbackStarted: false,
    });
  });

  it("validates payload safety before diagnostics attachment", () => {
    const payload = formatMicroResponseManualReviewDescriptor(readyInput());
    expect(validateMicroResponseManualReviewDescriptorPayload(payload).ok).toBe(true);

    const invalid = {
      ...payload,
      safeDescriptor: {
        ...payload.safeDescriptor,
        playbackUrl: "file:///C:/secret.wav",
      },
    };
    const validation = validateMicroResponseManualReviewDescriptorPayload(invalid);
    expect(validation.ok).toBe(false);
    expect(codes(validation)).toContain("E_PLAYBACK_URL_INVALID");
  });

  it("exposes gate details without treating runtime playback as required", () => {
    const gates = resolveMicroResponseManualReviewDescriptorSourceGates({
      ...allRequiredGates,
      JOI_MICRO_RESPONSE_PLAYBACK_ENABLED: "true",
    });

    expect(gates.source.enabled).toBe(true);
    expect(gates.file_staging.required).toBe(true);
    expect(gates.review_asset_staging.required).toBe(true);
    expect(gates.dev_only_playback.required).toBe(true);
    expect(gates.client_visible_audio.required).toBe(true);
    expect(gates.runtime_playback_reserved.required).toBe(false);
    expect(gates.runtime_playback_reserved.enabled).toBe(true);
  });

  it("does not import forbidden runtime, route, server, provider, public, audio, or file modules", () => {
    const source = readRepoFile("src/voice/microResponseManualReviewDescriptorSource.ts");

    expect(source).not.toContain("DuplexOrchestrator");
    expect(source).not.toContain("src/orchestrator");
    expect(source).not.toContain("../orchestrator");
    expect(source).not.toContain("ClientMessage");
    expect(source).not.toContain("ServerMessage");
    expect(source).not.toContain("SessionRecord");
    expect(source).not.toContain("CosyVoiceTtsProvider");
    expect(source).not.toContain("providers/interfaces");
    expect(source).not.toContain("websocket");
    expect(source).not.toContain("audioRoute");
    expect(source).not.toContain("public/");
    expect(source).not.toContain("new Audio");
    expect(source).not.toContain("createElement");
    expect(source).not.toContain("fetch(");
    expect(source).not.toContain("XMLHttpRequest");
    expect(source).not.toContain("from \"node:fs");
    expect(source).not.toContain("from 'node:fs");
    expect(source).not.toContain("copyFile");
    expect(source).not.toContain("stageMicroResponseReviewAssetFile");
    expect(source).not.toContain("stageMicroResponseReviewAsset(");
    expect(source).not.toContain("createMicroResponseDevOnlyManualPlaybackDescriptor(");
    expect(source).not.toContain("/data/joi-voice-lab/");
  });

  it("keeps the DEC-110 live integration limited to the authorized frozen snapshot path", () => {
    const orchestratorSource = readRepoFile("src/orchestrator/duplexOrchestrator.ts");
    const forbiddenFiles = [
      "src/websocket/protocol.ts",
      "src/websocket/server.ts",
      "src/websocket/audioRoute.ts",
      "src/providers/interfaces.ts",
      "src/providers/cosyVoiceTtsProvider.ts",
      "public/debug.html",
    ];

    expect(orchestratorSource).toContain("createMicroResponseManualReviewDescriptorDiagnostics");
    expect(orchestratorSource).toContain("MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY");
    expect(orchestratorSource).not.toContain("stageMicroResponseReviewAssetFile");
    expect(orchestratorSource).not.toContain("stageMicroResponseReviewAsset(");
    expect(orchestratorSource).not.toContain("createMicroResponseDevOnlyManualPlaybackDescriptor(");
    expect(orchestratorSource).not.toContain("CosyVoiceTtsProvider");
    expect(orchestratorSource).not.toContain("/data/joi-voice-lab/");

    for (const file of forbiddenFiles) {
      const text = readRepoFile(file);
      expect(text).not.toContain("microResponseManualReviewDescriptorSource");
      expect(text).not.toContain("micro-response-manual-review-descriptor-source-v1");
    }
  });
});
