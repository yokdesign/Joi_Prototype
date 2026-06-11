import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const MODULE_PATH = "public/debug-console-realtime-duplex-dev-loop.js";

function makeAudio() {
  return {
    play: vi.fn(() => Promise.resolve()),
    pause: vi.fn(),
    currentTime: 5,
  };
}

function loadModule(search = "") {
  const sandbox: Record<string, any> = {
    window: {
      location: { search },
      URLSearchParams,
    },
    URLSearchParams,
    module: { exports: {} },
    console: { warn: vi.fn(), error: vi.fn() },
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(MODULE_PATH, "utf8"), sandbox, { filename: MODULE_PATH });
  return sandbox.window.__joiRealtimeDuplexDevLoop__;
}

describe("WP-VOICE-REALTIME-DUPLEX-DEV-LOOP-V0-CORE-IMPLEMENT dev loop client module", () => {
  it("references the dev loop script after the micro-response audition lab lazy loader in debug.html", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    const labIndex = body.indexOf('<script src="/debug-console-micro-response-audition-lab.js"></script>');
    const loopIndex = body.indexOf('<script src="/debug-console-realtime-duplex-dev-loop.js"></script>');
    expect(labIndex).toBeGreaterThan(-1);
    expect(loopIndex).toBeGreaterThan(labIndex);
    expect(body).not.toContain('<script src="/debug-console-micro-response-batch02-reroll-audition-review.js"></script>');
  });

  it("wires stop_playback dispatch and flag-gated autoplay in debug.html", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    expect(body).toContain("window.__joiRealtimeDuplexDevLoop__.onServerMessage(msg");
    expect(body).toContain("window.__joiRealtimeDuplexDevLoop__.maybeAutoplay(audio, window)");
    expect(body).toContain('id="duplexDevLoopArmBtn"');
  });

  it("exposes a stable api with the v0 version", () => {
    const api = loadModule();
    expect(api.version).toBe("realtime-duplex-dev-loop-v0-client-v1");
    expect(api.envGate).toBe("JOI_REALTIME_DUPLEX_DEV_LOOP_V0");
    expect(api.productionPlaybackEnabled).toBe(false);
  });

  it("is OFF by default and ON only via ?duplexDevLoopV0=1|true", () => {
    expect(loadModule("").isEnabled()).toBe(false);
    expect(loadModule("?foo=bar").isEnabled()).toBe(false);
    expect(loadModule("?duplexDevLoopV0=0").isEnabled()).toBe(false);
    expect(loadModule("?duplexDevLoopV0=1").isEnabled()).toBe(true);
    expect(loadModule("?duplexDevLoopV0=true").isEnabled()).toBe(true);
  });

  it("is ON when the window gate is the literal \"true\"", () => {
    const api = loadModule("");
    const win: any = { JOI_REALTIME_DUPLEX_DEV_LOOP_V0: "true", location: { search: "" }, URLSearchParams };
    expect(api.isEnabled(win)).toBe(true);
    const winOff: any = { JOI_REALTIME_DUPLEX_DEV_LOOP_V0: "1", location: { search: "" }, URLSearchParams };
    expect(api.isEnabled(winOff)).toBe(false);
  });

  it("does NOT autoplay when the flag is off (production-safe default)", () => {
    const api = loadModule("");
    const audio = makeAudio();
    const result = api.maybeAutoplay(audio, { location: { search: "" }, URLSearchParams });
    expect(result.played).toBe(false);
    expect(result.reason).toBe("flag_off");
    expect(audio.play).not.toHaveBeenCalled();
  });

  it("does NOT autoplay when enabled but not armed", () => {
    const api = loadModule("?duplexDevLoopV0=1");
    const audio = makeAudio();
    const win = { location: { search: "?duplexDevLoopV0=1" }, URLSearchParams };
    const result = api.maybeAutoplay(audio, win);
    expect(result.played).toBe(false);
    expect(result.reason).toBe("not_armed");
    expect(audio.play).not.toHaveBeenCalled();
  });

  it("autoplays only when enabled AND armed", () => {
    const api = loadModule("?duplexDevLoopV0=1");
    const audio = makeAudio();
    const win = { location: { search: "?duplexDevLoopV0=1" }, URLSearchParams };
    api.arm();
    expect(api.isArmed()).toBe(true);
    const result = api.maybeAutoplay(audio, win);
    expect(result.played).toBe(true);
    expect(audio.play).toHaveBeenCalledTimes(1);
    api.disarm();
    expect(api.isArmed()).toBe(false);
  });

  it("stop_playback pauses and resets the audio widget", () => {
    const api = loadModule("?duplexDevLoopV0=1");
    const audio = makeAudio();
    const result = api.onServerMessage({ type: "stop_playback" }, { audio });
    expect(result.handled).toBe(true);
    expect(result.stopped).toBe(true);
    expect(audio.pause).toHaveBeenCalledTimes(1);
    expect(audio.currentTime).toBe(0);
  });

  it("ignores non-stop_playback server messages", () => {
    const api = loadModule("?duplexDevLoopV0=1");
    const audio = makeAudio();
    const result = api.onServerMessage({ type: "turn_finished" }, { audio });
    expect(result.handled).toBe(false);
    expect(audio.pause).not.toHaveBeenCalled();
  });
});
