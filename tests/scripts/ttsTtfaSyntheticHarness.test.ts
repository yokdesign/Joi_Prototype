import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

async function loadHarnessModule(): Promise<any> {
  return import("../../scripts/debug/ttsTtfaSyntheticHarness.mjs");
}

function expectNoSensitivePayload(value: unknown) {
  const serialized = JSON.stringify(value);

  expect(serialized).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|apiKey|audioBase64/iu);
  expect(serialized).not.toMatch(/base64|pcm16|wavBytes|blob|transcriptText|speakableText|promptText/iu);
  expect(serialized).not.toMatch(/\/recognize|\/synthesize|sk-[A-Za-z0-9]|hf_[A-Za-z0-9]/u);
  expect(serialized).not.toMatch(/OPENAI_API|ANTHROPIC_API|API_KEY|PASSWORD|SECRET|ACCESS_TOKEN|BEARERs+[A-Za-z0-9]/iu);
}

describe("TTS TTFA synthetic harness", () => {
  it("classifies cosyvoice-artifact-baseline first semantic audio as Red and product-blocking", async () => {
    const { runSyntheticTtfaHarness } = await loadHarnessModule();

    const result = await runSyntheticTtfaHarness({ scenario: "cosyvoice-artifact-baseline" });

    expect(result.scenario).toBe("cosyvoice-artifact-baseline");
    expect(result.providerMode).toBe("artifact");
    expect(result.bands.speechEndToFirstSemanticAudio).toBe("red");
    expect(result.metrics.speechEndToFirstSemanticAudioMs).toBeGreaterThan(1800);
    expect(result.classification).toBe("WARN_ARTIFACT_MODE_PRODUCT_BLOCKING");
  });

  it("streaming-low-ttfa has lower TTS request to first playable latency than artifact baseline", async () => {
    const { runSyntheticTtfaHarness } = await loadHarnessModule();

    const baseline = await runSyntheticTtfaHarness({ scenario: "cosyvoice-artifact-baseline" });
    const streaming = await runSyntheticTtfaHarness({ scenario: "streaming-low-ttfa" });

    expect(streaming.providerMode).toBe("streaming");
    expect(streaming.metrics.ttsRequestToFirstPlayableMs).toBeLessThan(baseline.metrics.ttsRequestToFirstPlayableMs);
    expect(streaming.metrics.ttsRequestToFirstPlayableMs).toBeLessThan(500);
  });

  it("llm-slow-tts-fast proves fast TTS alone does not meet first-audio target when LLM is slow", async () => {
    const { runSyntheticTtfaHarness } = await loadHarnessModule();

    const result = await runSyntheticTtfaHarness({ scenario: "llm-slow-tts-fast" });

    expect(result.metrics.ttsRequestToFirstPlayableMs).toBeLessThan(500);
    expect(result.metrics.llmRequestToFirstSpeakableChunkMs).toBeGreaterThanOrEqual(1900);
    expect(result.bands.speechEndToFirstSemanticAudio).toBe("red");
    expect(result.classification).toBe("WARN_LLM_FIRST_TOKEN_PRODUCT_BLOCKING");
  });

  it("llm-fast-tts-fast reaches Green or near-Green target", async () => {
    const { runSyntheticTtfaHarness } = await loadHarnessModule();

    const result = await runSyntheticTtfaHarness({ scenario: "llm-fast-tts-fast" });

    expect(["green", "yellow"]).toContain(result.bands.speechEndToFirstSemanticAudio);
    expect(result.metrics.speechEndToFirstSemanticAudioMs).toBeLessThanOrEqual(1100);
    expect(result.classification).toBe("PASS_REALTIME_TARGET_SYNTHETICALLY_MEETS_BAND");
  });

  it("prefetch reduces continuation/main queue gap compared with no-prefetch artifact chunks", async () => {
    const { runSyntheticTtfaHarness } = await loadHarnessModule();

    const noPrefetch = await runSyntheticTtfaHarness({ scenario: "artifact-with-shorter-chunks" });
    const prefetch = await runSyntheticTtfaHarness({ scenario: "artifact-with-prefetch" });

    expect(prefetch.metrics.continuationToMainGapMs).toBeLessThan(noPrefetch.metrics.continuationToMainGapMs);
    expect(prefetch.metrics.segmentQueueGapMs).toBeLessThan(noPrefetch.metrics.segmentQueueGapMs);
    expect(prefetch.metrics.playbackUnderrunCount).toBeLessThan(noPrefetch.metrics.playbackUnderrunCount);
  });

  it("treats mid-turn gap over 2000ms as a hard failure", async () => {
    const { runSyntheticTtfaHarness } = await loadHarnessModule();

    const result = await runSyntheticTtfaHarness({ scenario: "artifact-with-shorter-chunks" });

    expect(result.metrics.midTurnGapMaxMs).toBeGreaterThan(2000);
    expect(result.bands.midTurnGap).toBe("hard_failure");
    expect(result.classification).toBe("WARN_MID_TURN_UNDERRUN_PRODUCT_BLOCKING");
  });

  it("does not include raw text, audio, prompt, provider body, base64, or secrets in output JSON", async () => {
    const { runSyntheticTtfaHarness } = await loadHarnessModule();

    const result = await runSyntheticTtfaHarness({ scenario: "all" });

    expectNoSensitivePayload(result);
  });

  it("invalid scenario exits non-zero through the CLI with bounded classification", async () => {
    const { runSyntheticTtfaHarnessCli } = await loadHarnessModule();
    const logs: string[] = [];
    const errors: string[] = [];

    const exitCode = await runSyntheticTtfaHarnessCli(["--scenario", "missing-scenario"], {
      log: (value: string) => logs.push(value),
      error: (value: string) => errors.push(value),
    });

    expect(exitCode).toBe(1);
    expect(logs).toEqual([]);
    expect(errors.join("\n")).toContain("FAIL_SYNTHETIC_INPUT_INVALID");
    expectNoSensitivePayload(errors);
  });

  it("is deterministic for repeated runs", async () => {
    const { runSyntheticTtfaHarness } = await loadHarnessModule();

    const first = await runSyntheticTtfaHarness({ scenario: "artifact-with-prefetch" });
    const second = await runSyntheticTtfaHarness({ scenario: "artifact-with-prefetch" });

    expect(second).toEqual(first);
  });

  it("normalizes providerMode values to the allowed set", async () => {
    const { ALLOWED_PROVIDER_MODES, normalizeProviderMode, runSyntheticTtfaHarness } = await loadHarnessModule();

    expect(ALLOWED_PROVIDER_MODES).toEqual(["artifact", "chunked", "streaming", "realtime", "unknown"]);
    expect(normalizeProviderMode("Streaming")).toBe("streaming");
    expect(normalizeProviderMode("websocket")).toBe("unknown");

    const all = await runSyntheticTtfaHarness({ scenario: "all" });
    for (const scenario of all.scenarios) {
      expect(ALLOWED_PROVIDER_MODES).toContain(scenario.providerMode);
    }
  });

  it("computes cancel latency when cancel timestamps exist", async () => {
    const { runSyntheticTtfaHarness } = await loadHarnessModule();

    const result = await runSyntheticTtfaHarness({ scenario: "realtime-transport-target" });

    expect(result.metrics.cancelRequestedAtMs).toBe(1700);
    expect(result.metrics.cancelEffectiveAtMs).toBe(1840);
    expect(result.metrics.cancelLatencyMs).toBe(140);
  });

  it("uses null metrics for not-applicable values", async () => {
    const { runSyntheticTtfaHarness } = await loadHarnessModule();

    const artifact = await runSyntheticTtfaHarness({ scenario: "cosyvoice-artifact-baseline" });
    const realtime = await runSyntheticTtfaHarness({ scenario: "realtime-transport-target" });

    expect(artifact.metrics.cancelRequestedAtMs).toBeNull();
    expect(artifact.metrics.cancelEffectiveAtMs).toBeNull();
    expect(artifact.metrics.cancelLatencyMs).toBeNull();
    expect(realtime.metrics.ttsRequestToFirstArtifactMs).toBeNull();
  });

  it("CLI --scenario all includes all built-in scenarios", async () => {
    const { BUILT_IN_TTFA_SCENARIO_IDS, runSyntheticTtfaHarnessCli } = await loadHarnessModule();
    const logs: string[] = [];
    const errors: string[] = [];

    const exitCode = await runSyntheticTtfaHarnessCli(["--scenario", "all"], {
      log: (value: string) => logs.push(value),
      error: (value: string) => errors.push(value),
    });

    expect(exitCode).toBe(0);
    expect(errors).toEqual([]);
    for (const scenarioId of BUILT_IN_TTFA_SCENARIO_IDS) {
      expect(logs.join("\n")).toContain(scenarioId);
    }
  });

  it("--json-out writes bounded JSON to the requested /tmp path", async () => {
    const { BUILT_IN_TTFA_SCENARIO_IDS, runSyntheticTtfaHarnessCli } = await loadHarnessModule();
    const outputRoot = await mkdtemp(join(tmpdir(), "joi-tts-ttfa-synthetic-harness-test-"));
    const outputPath = join(outputRoot, "out.json");
    const logs: string[] = [];
    const errors: string[] = [];

    try {
      const exitCode = await runSyntheticTtfaHarnessCli(["--scenario", "all", "--json-out", outputPath], {
        log: (value: string) => logs.push(value),
        error: (value: string) => errors.push(value),
      });

      expect(exitCode).toBe(0);
      expect(errors).toEqual([]);
      expect(logs.join("\n")).toContain(`JSON_OUT=${outputPath}`);

      const raw = await readFile(outputPath, "utf8");
      const written = JSON.parse(raw);
      expect(written.scenarios.map((scenario: any) => scenario.scenario)).toEqual(BUILT_IN_TTFA_SCENARIO_IDS);
      expectNoSensitivePayload(written);
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  });

  it("harness source has no real recognize or synthesize call path", async () => {
    const scriptPath = resolve(repoRoot, "scripts/debug/ttsTtfaSyntheticHarness.mjs");
    const source = await readFile(scriptPath, "utf8");

    expect(source).not.toMatch(/\/recognize|\/synthesize|fetch\s*\(|XMLHttpRequest|axios\b/iu);
    expect(source).not.toMatch(/providerRequestBody|rawPrompt|rawMemory|providerMessages/iu);
  });
});
