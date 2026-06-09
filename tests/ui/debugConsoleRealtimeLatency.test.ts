import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const MODULE_PATH = "public/debug-console-owner-continuous-voice.js";

function loadModule(search = "", latencyWindowGate?: string) {
  const sandbox: Record<string, any> = {
    window: {
      location: { search },
      URLSearchParams,
      btoa: (s: string) => Buffer.from(s, "binary").toString("base64"),
    },
    URLSearchParams,
    btoa: (s: string) => Buffer.from(s, "binary").toString("base64"),
    module: { exports: {} },
    console: { warn: vi.fn(), error: vi.fn() },
    Date,
  };
  if (latencyWindowGate !== undefined) {
    sandbox.window.JOI_REALTIME_LATENCY_V0 = latencyWindowGate;
  }
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(MODULE_PATH, "utf8"), sandbox, {
    filename: MODULE_PATH,
  });
  return {
    latency: sandbox.window.__joiRealtimeLatency__,
    voice: sandbox.window.__joiOwnerContinuousVoice__,
  };
}

describe("WP-VOICE-REALTIME-DUPLEX-LATENCY-INSTRUMENTATION-IMPLEMENT (Sub-WP 2)", () => {
  it("exposes the dev-only latency recorder on the module and global scope", () => {
    const { latency, voice } = loadModule();
    expect(latency).toBeTruthy();
    expect(voice.latency).toBe(latency);
    expect(Array.isArray(latency.markers)).toBe(true);
    expect(latency.markers.length).toBe(15);
    expect(latency.windowGate).toBe("JOI_REALTIME_LATENCY_V0");
    // never enables production playback
    expect(voice.productionPlaybackEnabled).toBe(false);
  });

  it("is OFF by default: mark no-ops and records nothing", () => {
    const { latency } = loadModule("");
    expect(latency.isEnabled()).toBe(false);
    expect(latency.mark("owner_mic_start")).toBeNull();
    expect(latency.getMarks()).toEqual([]);
  });

  it("is ON via ?realtimeLatencyV0=1 and records marks", () => {
    const { latency } = loadModule("?realtimeLatencyV0=1");
    expect(latency.isEnabled()).toBe(true);
    const entry = latency.mark("owner_mic_start");
    expect(entry).not.toBeNull();
    expect(entry.name).toBe("owner_mic_start");
    expect(typeof entry.t).toBe("number");
    expect(latency.getMarks().length).toBe(1);
  });

  it("is ON via the window gate JOI_REALTIME_LATENCY_V0=true", () => {
    const { latency } = loadModule("", "true");
    expect(latency.isEnabled()).toBe(true);
    expect(latency.mark("playback_start")).not.toBeNull();
  });

  it("records monotonic (non-decreasing) timestamps", () => {
    const { latency } = loadModule("?realtimeLatencyV0=1");
    latency.mark("owner_mic_start");
    latency.mark("audio_chunk_first_sent");
    latency.mark("audio_chunk_last_sent");
    const marks = latency.getMarks();
    for (let i = 1; i < marks.length; i++) {
      expect(marks[i].t).toBeGreaterThanOrEqual(marks[i - 1].t);
    }
  });

  it("computes derived durations from recorded marks (via tOverride)", () => {
    const { latency } = loadModule("?realtimeLatencyV0=true");
    latency.mark("audio_chunk_last_sent", undefined, 1_000);
    latency.mark("asr_final_received", undefined, 1_600);
    latency.mark("llm_text_received", undefined, 2_900);
    latency.mark("tts_audio_uri_received", undefined, 5_900);
    latency.mark("audio_download_start", undefined, 5_900);
    latency.mark("audio_download_ready", undefined, 6_050);
    latency.mark("playback_start", undefined, 6_100);
    latency.mark("playback_end", undefined, 9_100);
    const d = latency.derive();
    expect(d.speechEndToAsrFinalMs).toBe(600);
    expect(d.asrFinalToLlmMs).toBe(1_300);
    expect(d.llmToTtsReadyMs).toBe(3_000);
    expect(d.ttsReadyToPlaybackStartMs).toBe(200);
    expect(d.audioDownloadMs).toBe(150);
    expect(d.totalSpeechEndToPlaybackStartMs).toBe(5_100);
    expect(d.playbackDurationMs).toBe(3_000);
  });

  it("exports a JSON report with marks + derived durations and NO audio payload", () => {
    const { latency } = loadModule("?realtimeLatencyV0=1");
    latency.mark("audio_chunk_last_sent", undefined, 1_000);
    latency.mark("playback_start", undefined, 6_100);
    const json = latency["export"]();
    const parsed = JSON.parse(json);
    expect(parsed.enabled).toBe(true);
    expect(Array.isArray(parsed.marks)).toBe(true);
    expect(parsed.derived.totalSpeechEndToPlaybackStartMs).toBe(5_100);
    // no audio/base64 payload fields anywhere in the export
    expect(json).not.toContain("pcm16Base64");
    expect(json).not.toContain("audio_chunk\"");
    for (const m of parsed.marks) {
      // marks carry name + timestamps + per-cycle/generation tags (no payload)
      expect(Object.keys(m).sort()).toEqual([
        "cycle",
        "generation",
        "name",
        "t",
        "wall",
      ]);
    }
  });

  it("rejects empty or overly long marker names", () => {
    const { latency } = loadModule("?realtimeLatencyV0=1");
    expect(latency.mark("")).toBeNull();
    expect(latency.mark("x".repeat(65))).toBeNull();
    expect(latency.getMarks().length).toBe(0);
  });

  it("reset() clears recorded marks", () => {
    const { latency } = loadModule("?realtimeLatencyV0=1");
    latency.mark("owner_mic_start");
    expect(latency.getMarks().length).toBe(1);
    latency.reset();
    expect(latency.getMarks().length).toBe(0);
  });

  it("wires the dev-only Export latency report button and markers in debug.html", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    expect(body).toContain('id="ownerVoiceExportLatencyBtn"');
    expect(body).toContain("Export latency report");
    expect(body).toContain("window.__joiRealtimeLatency__");
    expect(body).toContain('L.mark("owner_mic_start", window)');
    expect(body).toContain('L.mark("playback_start", window)');
    expect(body).toContain('L.mark("audio_chunk_first_sent", window)');
    expect(body).toContain('L.mark("tts_audio_uri_received", window)');
    // default-off dev gate must be referenced (query flag), not auto-enabled
    expect(body).toContain("realtimeLatencyV0");
  });
});
