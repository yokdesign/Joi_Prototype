import { lstat, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE,
  MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE,
} from "../../src/voice/microResponseDevOnlyManualPlaybackAdapter.js";
import {
  MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE,
  stageMicroResponseReviewAsset,
} from "../../src/voice/microResponseReviewAssetStaging.js";
import {
  MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE,
  MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_VERSION,
  createMicroResponseReviewAssetFileStager,
  resolveMicroResponseReviewAssetFileStagingGate,
  stageMicroResponseReviewAssetFile,
} from "../../src/voice/microResponseReviewAssetFileStaging.js";

const SAFE_REGISTRY_ID = "micro_ack_zh_soft_001";
const SAFE_ACK_SUMMARY = {
  registryId: SAFE_REGISTRY_ID,
  assetId: SAFE_REGISTRY_ID,
  category: "acknowledgement",
  label: "acknowledgement candidate",
  registryStatus: "registry_candidate",
  ownerStatus: "OWNER_ACCEPTED_CANDIDATE",
  tier: "tier_a_metadata_candidate",
  sourceStatus: "pass_pending_owner",
  durationMs: 600,
  audioSha256: "90255b4dd7b4227b6069caaf78fe627fd4b6aa3b691f7ec098b4499b59d71bb5",
} as const;

const FILE_STAGING_ENV = {
  [MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE]: "true",
  [MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE]: "true",
  [MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE]: "true",
  [MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE]: "true",
} as const;

const REVIEW_STAGING_OPTIONS = {
  envLike: {
    [MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE]: "true",
  },
  approvedAssetIds: [SAFE_REGISTRY_ID],
  ownerAcceptedAssetIds: [SAFE_REGISTRY_ID],
  retainedAssetIds: [SAFE_REGISTRY_ID],
  reviewAuthorizedAssetIds: [SAFE_REGISTRY_ID],
} as const;

const createdTempRoots: string[] = [];

async function makeTempRoot(label: string): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), `joi-10f-${label}-`));
  createdTempRoots.push(root);
  return root;
}

async function cleanupTempRoots(): Promise<void> {
  const roots = createdTempRoots.splice(0);
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })));
}

async function makeDummyWav(root: string, name = "operator-source.wav", bytes = Buffer.from("RIFF-joi-10f-dummy")) {
  const filePath = join(root, name);
  await writeFile(filePath, bytes);
  return filePath;
}

async function makeFixture() {
  const root = await makeTempRoot("fixture");
  const sourceRoot = join(root, "source");
  const stagingRoot = join(root, "staging");
  await mkdir(sourceRoot, { recursive: true });
  await mkdir(stagingRoot, { recursive: true });
  const sourcePath = await makeDummyWav(sourceRoot);
  return { root, sourceRoot, stagingRoot, sourcePath };
}

function stagedReviewResult(overrides: Record<string, unknown> = {}) {
  return stageMicroResponseReviewAsset(
    {
      assetId: SAFE_REGISTRY_ID,
      registryEntry: { ...SAFE_ACK_SUMMARY, ...overrides },
      mode: "dev",
      manual: true,
    },
    REVIEW_STAGING_OPTIONS,
  );
}

function input(overrides: Record<string, unknown> = {}) {
  return {
    registryId: SAFE_REGISTRY_ID,
    operatorSourcePath: "/tmp/not-created-yet.wav",
    reviewAssetStagingResult: stagedReviewResult(),
    context: {
      mode: "dev",
      manual: true,
      operatorConfirmed: true,
    },
    env: FILE_STAGING_ENV,
    ...overrides,
  };
}

describe("microResponseReviewAssetFileStaging", () => {
  it("keeps the file staging helper versioned and default-off behind a literal true gate", () => {
    expect(MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_VERSION).toBe("micro-response-review-asset-file-staging-v1");
    expect(resolveMicroResponseReviewAssetFileStagingGate({}).enabled).toBe(false);
    expect(resolveMicroResponseReviewAssetFileStagingGate({ [MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_ENV_GATE]: "1" }).enabled).toBe(false);
    expect(resolveMicroResponseReviewAssetFileStagingGate(FILE_STAGING_ENV).enabled).toBe(true);
  });

  it("blocks unless all DEC-107 gates except runtime playback are literal true", async () => {
    const fixture = await makeFixture();
    const base = input({ operatorSourcePath: fixture.sourcePath });

    expect((await stageMicroResponseReviewAssetFile({ ...base, env: {} }, { stagingRoot: fixture.stagingRoot })).status).toBe(
      "disabled",
    );
    expect(
      (
        await stageMicroResponseReviewAssetFile(
          { ...base, env: { ...FILE_STAGING_ENV, [MICRO_RESPONSE_REVIEW_ASSET_STAGING_ENV_GATE]: "false" } },
          { stagingRoot: fixture.stagingRoot },
        )
      ).status,
    ).toBe("blocked_review_asset_staging_gate");
    expect(
      (
        await stageMicroResponseReviewAssetFile(
          { ...base, env: { ...FILE_STAGING_ENV, [MICRO_RESPONSE_DEV_ONLY_PLAYBACK_ENV_GATE]: "false" } },
          { stagingRoot: fixture.stagingRoot },
        )
      ).status,
    ).toBe("blocked_dev_only_playback_gate");
    expect(
      (
        await stageMicroResponseReviewAssetFile(
          { ...base, env: { ...FILE_STAGING_ENV, [MICRO_RESPONSE_CLIENT_VISIBLE_AUDIO_ENV_GATE]: "false" } },
          { stagingRoot: fixture.stagingRoot },
        )
      ).status,
    ).toBe("blocked_client_visible_audio_gate");

    const result = await stageMicroResponseReviewAssetFile(
      { ...base, env: { ...FILE_STAGING_ENV, JOI_MICRO_RESPONSE_PLAYBACK_ENABLED: "false" } },
      { stagingRoot: fixture.stagingRoot },
    );
    expect(result.status).toBe("staged");

    await cleanupTempRoots();
  });

  it("blocks non-dev mode, missing manual intent, and missing operator confirmation", async () => {
    const fixture = await makeFixture();
    const base = input({ operatorSourcePath: fixture.sourcePath });

    expect((await stageMicroResponseReviewAssetFile({ ...base, context: { ...base.context, mode: "runtime" } }, { stagingRoot: fixture.stagingRoot })).status).toBe("blocked_not_dev");
    expect((await stageMicroResponseReviewAssetFile({ ...base, context: { ...base.context, manual: false } }, { stagingRoot: fixture.stagingRoot })).status).toBe("blocked_not_manual");
    expect((await stageMicroResponseReviewAssetFile({ ...base, context: { ...base.context, operatorConfirmed: false } }, { stagingRoot: fixture.stagingRoot })).status).toBe("blocked_operator_not_confirmed");

    await cleanupTempRoots();
  });

  it("blocks unknown, unsafe, traversal, and protocol-like registry ids before file I/O", async () => {
    const fixture = await makeFixture();
    for (const registryId of ["micro_missing_999", "../escape", "micro/bad", "micro%2fbad", "https://example.invalid/a"]) {
      const result = await stageMicroResponseReviewAssetFile(
        input({ registryId, operatorSourcePath: fixture.sourcePath }),
        { stagingRoot: fixture.stagingRoot },
      );
      expect(result.status, registryId).toBe("blocked_unknown_asset");
    }

    await cleanupTempRoots();
  });

  it("requires a staged 10D result with Owner acceptance, retained evidence, review authorization, and safe metadata", async () => {
    const fixture = await makeFixture();
    const base = input({ operatorSourcePath: fixture.sourcePath });

    expect(
      (
        await stageMicroResponseReviewAssetFile(
          { ...base, reviewAssetStagingResult: { status: "blocked_missing_owner_acceptance", evidence: { ownerAccepted: false } } },
          { stagingRoot: fixture.stagingRoot },
        )
      ).status,
    ).toBe("blocked_missing_owner_acceptance");
    expect(
      (
        await stageMicroResponseReviewAssetFile(
          {
            ...base,
            reviewAssetStagingResult: {
              status: "blocked_not_retained",
              evidence: { ownerAccepted: true, retained: false, reviewAuthorized: true, metadataSafe: true },
            },
          },
          { stagingRoot: fixture.stagingRoot },
        )
      ).status,
    ).toBe("blocked_missing_retained_evidence");
    expect(
      (
        await stageMicroResponseReviewAssetFile(
          {
            ...base,
            reviewAssetStagingResult: {
              status: "blocked_not_review_authorized",
              evidence: { ownerAccepted: true, retained: true, reviewAuthorized: false, metadataSafe: true },
            },
          },
          { stagingRoot: fixture.stagingRoot },
        )
      ).status,
    ).toBe("blocked_missing_review_authorization");
    expect(
      (
        await stageMicroResponseReviewAssetFile(
          {
            ...base,
            reviewAssetStagingResult: {
              status: "blocked_unsafe_metadata",
              evidence: { ownerAccepted: true, retained: true, reviewAuthorized: true, metadataSafe: false },
            },
          },
          { stagingRoot: fixture.stagingRoot },
        )
      ).status,
    ).toBe("blocked_unsafe_metadata");
    expect(
      (
        await stageMicroResponseReviewAssetFile(
          {
            ...base,
            reviewAssetStagingResult: {
              status: "review_candidate",
              stageable: false,
              evidence: { ownerAccepted: true, retained: true, reviewAuthorized: true, metadataSafe: true },
            },
          },
          { stagingRoot: fixture.stagingRoot },
        )
      ).status,
    ).toBe("blocked_not_review_staged");

    await cleanupTempRoots();
  });

  it("blocks forbidden data paths without touching them", async () => {
    const fixture = await makeFixture();
    const paths = [
      ["/data", "operator-source.wav"].join("/"),
      ["/data", "joi-voice-lab", "assets", "micro-response", "x.wav"].join("/"),
    ];

    for (const operatorSourcePath of paths) {
      const result = await stageMicroResponseReviewAssetFile(input({ operatorSourcePath }), {
        stagingRoot: fixture.stagingRoot,
      });
      expect(result.status, operatorSourcePath).toBe("blocked_forbidden_data_path");
    }

    await cleanupTempRoots();
  });

  it("blocks unsafe source files: missing files, non-wav extensions, symlinks, oversized files, and repo-tree sources", async () => {
    const fixture = await makeFixture();
    const textSource = await makeDummyWav(fixture.sourceRoot, "not-a-wav.txt");
    const largeSource = await makeDummyWav(fixture.sourceRoot, "large.wav", Buffer.alloc(9, 1));
    const symlinkPath = join(fixture.sourceRoot, "linked.wav");
    await symlink(fixture.sourcePath, symlinkPath);

    expect((await stageMicroResponseReviewAssetFile(input({ operatorSourcePath: join(fixture.sourceRoot, "missing.wav") }), { stagingRoot: fixture.stagingRoot })).status).toBe("blocked_unsafe_source");
    expect((await stageMicroResponseReviewAssetFile(input({ operatorSourcePath: textSource }), { stagingRoot: fixture.stagingRoot })).status).toBe("blocked_non_wav");
    expect((await stageMicroResponseReviewAssetFile(input({ operatorSourcePath: symlinkPath }), { stagingRoot: fixture.stagingRoot })).status).toBe("blocked_symlink");
    expect((await stageMicroResponseReviewAssetFile(input({ operatorSourcePath: largeSource }), { stagingRoot: fixture.stagingRoot, maxBytes: 8 })).status).toBe("blocked_too_large");
    expect((await stageMicroResponseReviewAssetFile(input({ operatorSourcePath: resolve("package.json") }), { stagingRoot: fixture.stagingRoot })).status).toBe("blocked_unsafe_source");

    await cleanupTempRoots();
  });

  it("blocks unsafe destinations, path escape attempts, and existing destination files", async () => {
    const fixture = await makeFixture();
    const base = input({ operatorSourcePath: fixture.sourcePath });
    await writeFile(join(fixture.stagingRoot, `${SAFE_REGISTRY_ID}.wav`), "already exists");

    expect((await stageMicroResponseReviewAssetFile(base, { stagingRoot: fixture.stagingRoot })).status).toBe(
      "blocked_existing_destination",
    );
    expect(
      (
        await stageMicroResponseReviewAssetFile(
          input({
            registryId: "../escape",
            operatorSourcePath: fixture.sourcePath,
          }),
          { stagingRoot: fixture.stagingRoot },
        )
      ).status,
    ).toBe("blocked_unknown_asset");

    await cleanupTempRoots();
  });

  it("copies a dummy temp wav to the dev cache on the happy path and returns only safe descriptor metadata", async () => {
    const fixture = await makeFixture();
    const before = JSON.stringify(input({ operatorSourcePath: fixture.sourcePath }));
    const stager = createMicroResponseReviewAssetFileStager({
      stagingRoot: fixture.stagingRoot,
      now: () => 1780676000000,
    });
    const request = input({ operatorSourcePath: fixture.sourcePath });

    const result = await stager.stageFile(request);
    const serialized = JSON.stringify(result);

    expect(result).toMatchObject({
      version: MICRO_RESPONSE_REVIEW_ASSET_FILE_STAGING_VERSION,
      status: "staged",
      registryId: SAFE_REGISTRY_ID,
      staged: true,
      safeDescriptor: {
        registryId: SAFE_REGISTRY_ID,
        stagedFileName: `${SAFE_REGISTRY_ID}.wav`,
        playbackUrl: `/audio/tts-audio/micro_response_dev/${SAFE_REGISTRY_ID}.wav`,
        routeKind: "existing-tts-audio-transport",
        devOnly: true,
        manualOnly: true,
        clientVisibleAudio: true,
        playbackStarted: false,
        runtimeTriggered: false,
        audioGenerated: false,
      },
    });
    expect(result.safeDescriptor?.bytes).toBe(Buffer.from("RIFF-joi-10f-dummy").length);
    expect(serialized).not.toContain(fixture.sourcePath);
    expect(serialized).not.toContain(fixture.stagingRoot);
    expect(serialized).not.toContain("/data/joi-voice-lab");
    expect(JSON.stringify(request)).toBe(before);

    const stagedPath = join(fixture.stagingRoot, `${SAFE_REGISTRY_ID}.wav`);
    expect(await readFile(stagedPath, "utf8")).toBe("RIFF-joi-10f-dummy");
    expect((await lstat(stagedPath)).isFile()).toBe(true);

    await cleanupTempRoots();
  });

  it("keeps the module disconnected from endpoints, WebSocket, providers, runtime playback, public UI, and media parsing", async () => {
    const moduleSource = await readFile(
      new URL("../../src/voice/microResponseReviewAssetFileStaging.ts", import.meta.url),
      "utf8",
    );

    for (const forbidden of [
      "CosyVoice",
      "TtsProvider",
      "DuplexOrchestrator",
      "ClientMessage",
      "ServerMessage",
      "WebSocket",
      "document.createElement",
      "new Audio",
      "fetch(",
      "decodeAudio",
      "parseWav",
      "/data/joi-voice-lab",
      "/api/",
    ]) {
      expect(moduleSource).not.toContain(forbidden);
    }
  });
});
