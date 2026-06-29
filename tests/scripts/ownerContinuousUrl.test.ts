import { describe, expect, it } from "vitest";
import {
  buildOwnerContinuousUrl,
  formatMarkdownLink,
  listOwnerContinuousUrlPresets,
  requiredFlagsForPreset,
  runtimeEnvForPreset,
  runtimeEnvLinesForPreset,
  runOwnerContinuousUrlCli,
  validateOwnerContinuousUrl,
} from "../../scripts/debug/ownerContinuousUrl.mjs";

const PRESENCE_CADENCE_URL =
  "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&presenceMicroResponseAudibleLaneV0=1&realtimeLatencyV0=1&downlinkLagV0=1&ownerContinuousAutoExportV0=1";

const EARLY_TTS_E2E_URL =
  "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1&downlinkLagV0=1&ownerContinuousAutoExportV0=1";

const WEBAUDIO_SEAM_E2E_URL =
  "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&webAudioStreamingSeamSchedulerV0=1&realtimeLatencyV0=1&downlinkLagV0=1&ownerContinuousAutoExportV0=1";

describe("ownerContinuousUrl canonical generator", () => {
  it("builds presence-cadence-e2e with ownerContinuousAutoExportV0=1", () => {
    const url = buildOwnerContinuousUrl("presence-cadence-e2e", { port: 8894 });

    expect(url).toBe(PRESENCE_CADENCE_URL);
    expect(url).toContain("ownerContinuousAutoExportV0=1");
  });

  it("sanitizer-e2e includes ownerContinuousAutoExportV0=1", () => {
    const url = buildOwnerContinuousUrl("sanitizer-e2e", { port: 8894 });

    expect(url).toContain("ownerContinuousVoiceV0=1");
    expect(url).toContain("presenceMicroResponseAudibleLaneV0=1");
    expect(url).toContain("ownerContinuousAutoExportV0=1");
  });

  it("latency-baseline-v2 includes downlinkLagV0=1 and ownerContinuousAutoExportV0=1", () => {
    const url = buildOwnerContinuousUrl("latency-baseline-v2", { port: 8894 });

    expect(url).toBe(
      "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&realtimeLatencyV0=1&downlinkLagV0=1&ownerContinuousAutoExportV0=1",
    );
    expect(url).toContain("downlinkLagV0=1");
    expect(url).toContain("ownerContinuousAutoExportV0=1");
  });

  it("builds early-tts-e2e as an evidence URL without pretending URL enables server early TTS", () => {
    const url = buildOwnerContinuousUrl("early-tts-e2e", { port: 8894 });

    expect(url).toBe(EARLY_TTS_E2E_URL);
    expect(url).toContain("ownerContinuousVoiceV0=1");
    expect(url).toContain("ttsStreamingVerticalSliceV0=1");
    expect(url).toContain("realtimeLatencyV0=1");
    expect(url).toContain("downlinkLagV0=1");
    expect(url).toContain("ownerContinuousAutoExportV0=1");
    expect(url).not.toContain("presenceMicroResponseAudibleLaneV0=1");
    expect(url).not.toMatch(/firstSpeakable|earlyTts|JOI_FIRST_SPEAKABLE_CHUNK_EARLY_TTS_V0/u);
    expect(requiredFlagsForPreset("early-tts-e2e")).toEqual([
      "ownerContinuousVoiceV0",
      "ttsStreamingVerticalSliceV0",
      "realtimeLatencyV0",
      "downlinkLagV0",
      "ownerContinuousAutoExportV0",
    ]);
  });

  it("builds cosyvoice3-webaudio-seam-e2e with the explicit default-off WebAudio scheduler flag", () => {
    const url = buildOwnerContinuousUrl("cosyvoice3-webaudio-seam-e2e", { port: 8894 });

    expect(url).toBe(WEBAUDIO_SEAM_E2E_URL);
    expect(url).toContain("ttsStreamingVerticalSliceV0=1");
    expect(url).toContain("webAudioStreamingSeamSchedulerV0=1");
    expect(url).toContain("ownerContinuousAutoExportV0=1");
    expect(requiredFlagsForPreset("cosyvoice3-webaudio-seam-e2e")).toEqual([
      "ownerContinuousVoiceV0",
      "ttsStreamingVerticalSliceV0",
      "webAudioStreamingSeamSchedulerV0",
      "realtimeLatencyV0",
      "downlinkLagV0",
      "ownerContinuousAutoExportV0",
    ]);
  });

  it("declares both backend runtime gates required by early-tts-e2e", () => {
    expect(runtimeEnvForPreset("early-tts-e2e")).toEqual({
      JOI_FIRST_SPEAKABLE_CHUNK_EARLY_TTS_V0: "true",
      JOI_TTS_STREAMING_VERTICAL_SLICE_V0: "true",
    });
    expect(runtimeEnvLinesForPreset("early-tts-e2e")).toEqual([
      "JOI_FIRST_SPEAKABLE_CHUNK_EARLY_TTS_V0=true",
      "JOI_TTS_STREAMING_VERTICAL_SLICE_V0=true",
    ]);
  });

  it("CLI prints early-tts-e2e backend runtime gates without secrets", () => {
    const logs: string[] = [];
    const io = {
      log: (value: string) => logs.push(value),
      error: () => {},
    };

    expect(runOwnerContinuousUrlCli(["runtime-env", "early-tts-e2e"], io)).toBe(0);
    expect(logs[0]).toBe("JOI_FIRST_SPEAKABLE_CHUNK_EARLY_TTS_V0=true\nJOI_TTS_STREAMING_VERTICAL_SLICE_V0=true");
    expect(logs[0]).not.toMatch(/API|KEY|SECRET|TOKEN|PASSWORD/i);
  });

  it("default CLI output for presence-cadence-e2e is a raw URL", () => {
    const logs: string[] = [];
    const io = {
      log: (value: string) => logs.push(value),
      error: () => {},
    };

    expect(runOwnerContinuousUrlCli(["presence-cadence-e2e", "--port", "8894"], io)).toBe(0);
    expect(logs[0]).toBe(PRESENCE_CADENCE_URL);
  });

  it("default CLI output for early-tts-e2e is a raw URL", () => {
    const logs: string[] = [];
    const io = {
      log: (value: string) => logs.push(value),
      error: () => {},
    };

    expect(runOwnerContinuousUrlCli(["early-tts-e2e", "--port", "8894"], io)).toBe(0);
    expect(logs[0]).toBe(EARLY_TTS_E2E_URL);
  });

  it("--format raw outputs a raw URL", () => {
    const logs: string[] = [];
    const io = {
      log: (value: string) => logs.push(value),
      error: () => {},
    };

    expect(runOwnerContinuousUrlCli(["presence-cadence-e2e", "--port", "8894", "--format", "raw"], io)).toBe(0);
    expect(logs[0]).toBe(PRESENCE_CADENCE_URL);
  });

  it("--format markdown outputs a Markdown link", () => {
    const logs: string[] = [];
    const io = {
      log: (value: string) => logs.push(value),
      error: () => {},
    };

    expect(runOwnerContinuousUrlCli(["presence-cadence-e2e", "--port", "8894", "--format", "markdown"], io)).toBe(0);
    expect(logs[0]).toBe(formatMarkdownLink(PRESENCE_CADENCE_URL));
  });

  it("--format markdown remains compatible for early-tts-e2e", () => {
    const logs: string[] = [];
    const io = {
      log: (value: string) => logs.push(value),
      error: () => {},
    };

    expect(runOwnerContinuousUrlCli(["early-tts-e2e", "--port", "8894", "--format", "markdown"], io)).toBe(0);
    expect(logs[0]).toBe(formatMarkdownLink(EARLY_TTS_E2E_URL));
  });

  it("validator accepts raw URL input", () => {
    expect(validateOwnerContinuousUrl(PRESENCE_CADENCE_URL, {
      preset: "presence-cadence-e2e",
      port: 8894,
      strictPort: true,
    }).ok).toBe(true);
  });

  it("validator accepts a Markdown link by extracting the href", () => {
    expect(validateOwnerContinuousUrl(formatMarkdownLink(PRESENCE_CADENCE_URL), {
      preset: "presence-cadence-e2e",
      port: 8894,
      strictPort: true,
    }).ok).toBe(true);
  });

  it("validator accepts early-tts-e2e URL and Markdown input with strict port", () => {
    expect(validateOwnerContinuousUrl(EARLY_TTS_E2E_URL, {
      preset: "early-tts-e2e",
      port: 8894,
      strictPort: true,
    }).ok).toBe(true);
    expect(validateOwnerContinuousUrl(formatMarkdownLink(EARLY_TTS_E2E_URL), {
      preset: "early-tts-e2e",
      port: 8894,
      strictPort: true,
    }).ok).toBe(true);
  });

  it("validator rejects malformed Markdown links", () => {
    const result = validateOwnerContinuousUrl(`[broken](${PRESENCE_CADENCE_URL}`, { preset: "presence-cadence-e2e" });
    expect(result.ok).toBe(false);
    expect(result.errors).toContain("malformed Markdown link");
  });

  it("validator rejects missing ownerContinuousAutoExportV0=1", () => {
    const missingAutoExport =
      "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&presenceMicroResponseAudibleLaneV0=1&realtimeLatencyV0=1&downlinkLagV0=1";
    const result = validateOwnerContinuousUrl(missingAutoExport, { preset: "presence-cadence-e2e" });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("missing required flag ownerContinuousAutoExportV0=1");
  });

  it("validator rejects missing evidence and presence flags for gated presets", () => {
    const missingRealtime =
      "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&presenceMicroResponseAudibleLaneV0=1&downlinkLagV0=1&ownerContinuousAutoExportV0=1";
    const missingDownlink =
      "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&presenceMicroResponseAudibleLaneV0=1&realtimeLatencyV0=1&ownerContinuousAutoExportV0=1";
    const missingPresence =
      "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&realtimeLatencyV0=1&downlinkLagV0=1&ownerContinuousAutoExportV0=1";

    expect(validateOwnerContinuousUrl(missingRealtime, {
      preset: "presence-cadence-e2e",
    }).errors).toContain("missing required flag realtimeLatencyV0=1");
    expect(validateOwnerContinuousUrl(missingDownlink, {
      preset: "latency-baseline-v2",
    }).errors).toContain("missing required flag downlinkLagV0=1");
    expect(validateOwnerContinuousUrl(missingPresence, {
      preset: "presence-cadence-e2e",
    }).errors).toContain("missing required flag presenceMicroResponseAudibleLaneV0=1");
  });

  it("validator rejects wrong port when strict port is requested", () => {
    const wrongPort = buildOwnerContinuousUrl("presence-cadence-e2e", { port: 8895 });
    const result = validateOwnerContinuousUrl(wrongPort, {
      preset: "presence-cadence-e2e",
      port: 8894,
      strictPort: true,
    });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("port must be 8894; got 8895");
  });

  it("validator rejects WebAudio seam preset URLs missing the scheduler flag", () => {
    const missingScheduler =
      "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1&downlinkLagV0=1&ownerContinuousAutoExportV0=1";

    expect(validateOwnerContinuousUrl(WEBAUDIO_SEAM_E2E_URL, {
      preset: "cosyvoice3-webaudio-seam-e2e",
      port: 8894,
      strictPort: true,
    }).ok).toBe(true);
    expect(validateOwnerContinuousUrl(missingScheduler, {
      preset: "cosyvoice3-webaudio-seam-e2e",
    }).errors).toContain("missing required flag webAudioStreamingSeamSchedulerV0=1");
  });

  it("validator rejects early-tts-e2e wrong strict port and missing auto export", () => {
    const wrongPort = buildOwnerContinuousUrl("early-tts-e2e", { port: 8895 });
    const missingAutoExport =
      "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1&downlinkLagV0=1";
    const missingStreamingFlag =
      "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&realtimeLatencyV0=1&downlinkLagV0=1&ownerContinuousAutoExportV0=1";

    expect(validateOwnerContinuousUrl(wrongPort, {
      preset: "early-tts-e2e",
      port: 8894,
      strictPort: true,
    }).errors).toContain("port must be 8894; got 8895");
    expect(validateOwnerContinuousUrl(missingAutoExport, {
      preset: "early-tts-e2e",
    }).errors).toContain("missing required flag ownerContinuousAutoExportV0=1");
    expect(validateOwnerContinuousUrl(missingStreamingFlag, {
      preset: "early-tts-e2e",
    }).errors).toContain("missing required flag ttsStreamingVerticalSliceV0=1");
  });

  it("validator rejects /debug.html because the debug panel is served from root", () => {
    const wrongPath = PRESENCE_CADENCE_URL.replace("8894/?", "8894/debug.html?");
    const result = validateOwnerContinuousUrl(wrongPath, { preset: "presence-cadence-e2e" });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("path must be /; /debug.html does not serve the debug panel");
  });

  it("validator rejects /debug.html for early-tts-e2e", () => {
    const wrongPath = EARLY_TTS_E2E_URL.replace("8894/?", "8894/debug.html?");
    const result = validateOwnerContinuousUrl(wrongPath, { preset: "early-tts-e2e" });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("path must be /; /debug.html does not serve the debug panel");
  });

  it("output is stable and query flags are deterministic", () => {
    const first = buildOwnerContinuousUrl("presence-cadence-e2e", { port: "8894" });
    const second = buildOwnerContinuousUrl("presence-cadence-e2e", { port: 8894 });
    const query = first.split("?")[1];

    expect(first).toBe(second);
    expect(query).toBe(
      "ownerContinuousVoiceV0=1&presenceMicroResponseAudibleLaneV0=1&realtimeLatencyV0=1&downlinkLagV0=1&ownerContinuousAutoExportV0=1",
    );
    expect(requiredFlagsForPreset("presence-cadence-e2e")).toEqual([
      "ownerContinuousVoiceV0",
      "presenceMicroResponseAudibleLaneV0",
      "realtimeLatencyV0",
      "downlinkLagV0",
      "ownerContinuousAutoExportV0",
    ]);
  });

  it("keeps existing preset URLs stable after adding early-tts-e2e", () => {
    expect(buildOwnerContinuousUrl("owner-continuous-basic", { port: 8894 })).toBe(
      "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1",
    );
    expect(buildOwnerContinuousUrl("presence-cadence-e2e", { port: 8894 })).toBe(PRESENCE_CADENCE_URL);
    expect(buildOwnerContinuousUrl("sanitizer-e2e", { port: 8894 })).toBe(PRESENCE_CADENCE_URL);
    expect(buildOwnerContinuousUrl("latency-baseline-v2", { port: 8894 })).toBe(
      "http://127.0.0.1:8894/?ownerContinuousVoiceV0=1&realtimeLatencyV0=1&downlinkLagV0=1&ownerContinuousAutoExportV0=1",
    );
    expect(buildOwnerContinuousUrl("manual-audible-playback", { port: 8894 })).toBe(PRESENCE_CADENCE_URL);
    expect(buildOwnerContinuousUrl("cosyvoice3-webaudio-seam-e2e", { port: 8894 })).toBe(WEBAUDIO_SEAM_E2E_URL);
  });

  it("does not emit private paths or secrets", () => {
    const output = listOwnerContinuousUrlPresets()
      .map((preset) => `${preset}\n${buildOwnerContinuousUrl(preset, { port: 8894 })}`)
      .join("\n");

    expect(output).not.toMatch(/\/home\/agent/i);
    expect(output).not.toMatch(/C:\\Users/i);
    expect(output).not.toMatch(/sk-[A-Za-z0-9]/i);
    expect(output).not.toMatch(/hf_[A-Za-z0-9]/i);
    expect(output).not.toMatch(/OPENAI_API|OPENROUTER_API|PASSWORD|SECRET|TOKEN/i);
  });

  it("CLI generation and validation use the same canonical rules", () => {
    const logs: string[] = [];
    const errors: string[] = [];
    const io = {
      log: (value: string) => logs.push(value),
      error: (value: string) => errors.push(value),
    };

    expect(runOwnerContinuousUrlCli(["presence-cadence-e2e", "--port", "8894"], io)).toBe(0);
    expect(logs[0]).toBe(PRESENCE_CADENCE_URL);

    expect(runOwnerContinuousUrlCli(["validate", PRESENCE_CADENCE_URL, "--preset", "presence-cadence-e2e", "--port", "8894", "--strict-port"], io)).toBe(0);
    expect(logs[1]).toBe("VALID presence-cadence-e2e");
    expect(errors).toEqual([]);
  });
});
