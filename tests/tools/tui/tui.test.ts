/**
 * himo-tui Phase 1 + Phase 2 — unit tests.
 *
 * Coverage (all read-only; no network access; no real I/O):
 *   - Phase 1: CLI parsing, mock snapshot rendering (banner, 6 panels,
 *     topbar, health/latest/history, latency, footer), defensive
 *     redaction, error-state rendering.
 *   - Phase 2: --interval-ms / --history-interval-ms / --no-clear /
 *     --max-frames parsing; resolveMaxFrames; StatsTracker min/max/avg
 *     + error/timeout counters; runPollLoop with injectable fetcher /
 *     clock / sleeper / writer / onFrame (no real timers, no real
 *     network); history-cache cadence (history fetched at frame 0 only
 *     when historyIntervalMs >= total elapsed); cap=5 preservation;
 *     source-grep guarantee that `http.ts` and `poller.ts` contain NO
 *     POST/PUT/DELETE/PATCH path.
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  parseArgs,
  resolveMaxFrames,
  shouldEnableInteractive,
} from "../../../src/tools/tui/index.js";
import {
  buildMockSnapshot,
  createMockFetcher,
} from "../../../src/tools/tui/mock.js";
import {
  buildMockGlobalObservationFrame,
  createLatencyMatrixTracker,
} from "../../../src/tools/tui/global.js";
import {
  createWakeupSignal,
  runPollLoop,
  type UiState,
} from "../../../src/tools/tui/poller.js";
import { renderSnapshot } from "../../../src/tools/tui/render.js";
import { StatsTracker } from "../../../src/tools/tui/stats.js";
import {
  READ_ONLY_BANNER,
  WS_ALLOWED_OUTGOING_TYPES,
  type CliArgs,
  type FetchOutcome,
  type HealthResponse,
  type HistoryResponse,
  type LatestResponse,
  type Snapshot,
  type SnapshotFetcher,
  type WsObserverStateSnapshot,
} from "../../../src/tools/tui/types.js";
import {
  WsObserver,
  createDisabledWsState,
  redactSessionId,
  sanitizeError,
  type ObservableSocket,
} from "../../../src/tools/tui/ws.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC_TUI = resolve(HERE, "../../../src/tools/tui");

function baseCliArgs(overrides: Partial<CliArgs> = {}): CliArgs {
  return {
    target: "http://127.0.0.1:8891",
    label: "himo-kl-joi",
    once: false,
    mock: true,
    intervalMs: 200,
    historyIntervalMs: 5000,
    noClear: true,
    maxFrames: 1,
    ws: null,
    wsTimeoutMs: 1000,
    wsSessionId: null,
    wsPullIntervalMs: 2000,
    noInteractive: false,
    noColor: false,
    color: false,
    profile: "core",
    opcHost: "joi-opc-4x4090",
    gemmaUrl: "http://127.0.0.1:18088/v1",
    ttsUrl: null,
    asrUrl: null,
    publicUrl: null,
    latencyWindow: 24,
    probeTimeoutMs: 2000,
    unknownArgs: [],
    ...overrides,
  };
}

function ok<T>(data: T, latencyMs = 5): FetchOutcome<T> {
  return { ok: true, data, status: 200, latencyMs, error: null };
}

function fail<T>(
  status: number | null,
  latencyMs: number,
  error: string,
): FetchOutcome<T> {
  return { ok: false, data: null, status, latencyMs, error };
}

// ---------- Phase 1 + Phase 2 CLI parsing -----------------------------------

describe("himo-tui — CLI parsing (Phase 1 + Phase 2)", () => {
  it("returns Phase 2 + Phase 3 defaults when argv is empty", () => {
    const args = parseArgs([]);
    expect(args.target).toBe("http://127.0.0.1:8891");
    expect(args.label).toBe("himo-kl-joi");
    expect(args.once).toBe(false);
    expect(args.mock).toBe(false);
    expect(args.intervalMs).toBe(2000);
    expect(args.historyIntervalMs).toBe(5000);
    expect(args.noClear).toBe(false);
    expect(args.maxFrames).toBeNull();
    expect(args.ws).toBeNull();
    expect(args.wsTimeoutMs).toBe(1000);
    expect(args.wsSessionId).toBeNull();
    expect(args.wsPullIntervalMs).toBe(2000);
    expect(args.noInteractive).toBe(false);
    expect(args.noColor).toBe(false);
    expect(args.color).toBe(false);
    expect(args.profile).toBe("core");
    expect(args.opcHost).toBe("joi-opc-4x4090");
    expect(args.gemmaUrl).toBe("http://127.0.0.1:18088/v1");
    expect(args.ttsUrl).toBeNull();
    expect(args.asrUrl).toBeNull();
    expect(args.publicUrl).toBeNull();
    expect(args.latencyWindow).toBe(24);
    expect(args.probeTimeoutMs).toBe(2000);
    expect(args.unknownArgs).toEqual([]);
  });

  it("parses global flight deck profile and probe flags", () => {
    const args = parseArgs([
      "--profile",
      "himo-opc",
      "--opc-host",
      "opc-alias",
      "--gemma-url",
      "http://127.0.0.1:18088/v1",
      "--tts-url",
      "http://127.0.0.1:18897",
      "--asr-url",
      "http://127.0.0.1:18900",
      "--public-url",
      "https://example.trycloudflare.com/v1",
      "--latency-window",
      "8",
      "--probe-timeout-ms",
      "750",
    ]);
    expect(args.profile).toBe("himo-opc");
    expect(args.opcHost).toBe("opc-alias");
    expect(args.gemmaUrl).toBe("http://127.0.0.1:18088/v1");
    expect(args.ttsUrl).toBe("http://127.0.0.1:18897");
    expect(args.asrUrl).toBe("http://127.0.0.1:18900");
    expect(args.publicUrl).toBe("https://example.trycloudflare.com/v1");
    expect(args.latencyWindow).toBe(8);
    expect(args.probeTimeoutMs).toBe(750);
  });

  it("rejects invalid profile and non-positive global probe numbers", () => {
    const args = parseArgs([
      "--profile",
      "unsafe",
      "--latency-window",
      "0",
      "--probe-timeout-ms",
      "-1",
    ]);
    expect(args.profile).toBe("core");
    expect(args.latencyWindow).toBe(24);
    expect(args.probeTimeoutMs).toBe(2000);
    expect(args.unknownArgs).toContain("--profile=unsafe");
  });

  it("Phase 4A-ii: parses --no-interactive into noInteractive=true", () => {
    expect(parseArgs(["--no-interactive"]).noInteractive).toBe(true);
    expect(
      parseArgs(["--target", "http://x", "--no-interactive"]).noInteractive,
    ).toBe(true);
  });

  it("Phase 4A-v: defaults noColor=false and color=false when color flags are absent", () => {
    expect(parseArgs([]).noColor).toBe(false);
    expect(parseArgs([]).color).toBe(false);
    expect(parseArgs(["--target", "http://x"]).noColor).toBe(false);
    expect(parseArgs(["--target", "http://x"]).color).toBe(false);
  });

  it("Phase 4A-v: parses --no-color into noColor=true", () => {
    const plain = parseArgs(["--no-color"]);
    expect(plain.noColor).toBe(true);
    expect(plain.color).toBe(false);
    expect(
      parseArgs(["--target", "http://x", "--no-color"]).noColor,
    ).toBe(true);
  });

  it("Phase 4A-v: parses --color and lets the later color flag win", () => {
    const forced = parseArgs(["--color"]);
    expect(forced.color).toBe(true);
    expect(forced.noColor).toBe(false);
    expect(parseArgs(["--no-color", "--color"]).color).toBe(true);
    expect(parseArgs(["--color", "--no-color"]).noColor).toBe(true);
  });

  it("parses --ws / --ws-timeout-ms / --ws-session-id / --ws-pull-interval-ms", () => {
    const args = parseArgs([
      "--ws",
      "ws://example.test:8891",
      "--ws-timeout-ms",
      "2500",
      "--ws-session-id",
      "demo-session-xyz",
      "--ws-pull-interval-ms",
      "3000",
    ]);
    expect(args.ws).toBe("ws://example.test:8891");
    expect(args.wsTimeoutMs).toBe(2500);
    expect(args.wsSessionId).toBe("demo-session-xyz");
    expect(args.wsPullIntervalMs).toBe(3000);
  });

  it("rejects non-positive numbers for --ws-timeout-ms / --ws-pull-interval-ms", () => {
    const args = parseArgs([
      "--ws-timeout-ms",
      "-10",
      "--ws-pull-interval-ms",
      "abc",
    ]);
    expect(args.wsTimeoutMs).toBe(1000);
    expect(args.wsPullIntervalMs).toBe(2000);
  });

  it("parses --target / --label / --once / --mock together", () => {
    const args = parseArgs([
      "--target",
      "http://example.test:9999",
      "--label",
      "ci-worker",
      "--once",
      "--mock",
    ]);
    expect(args.target).toBe("http://example.test:9999");
    expect(args.label).toBe("ci-worker");
    expect(args.once).toBe(true);
    expect(args.mock).toBe(true);
  });

  it("parses --interval-ms and --history-interval-ms", () => {
    const args = parseArgs([
      "--interval-ms",
      "1500",
      "--history-interval-ms",
      "10000",
    ]);
    expect(args.intervalMs).toBe(1500);
    expect(args.historyIntervalMs).toBe(10000);
  });

  it("parses --no-clear and --max-frames", () => {
    const args = parseArgs(["--no-clear", "--max-frames", "3"]);
    expect(args.noClear).toBe(true);
    expect(args.maxFrames).toBe(3);
  });

  it("rejects non-positive numbers for --interval-ms / --max-frames", () => {
    const args = parseArgs([
      "--interval-ms",
      "-100",
      "--history-interval-ms",
      "0",
      "--max-frames",
      "abc",
    ]);
    expect(args.intervalMs).toBe(2000);
    expect(args.historyIntervalMs).toBe(5000);
    expect(args.maxFrames).toBeNull();
  });

  it("collects unknown flags for warning and never throws", () => {
    const args = parseArgs(["--bogus", "x", "--also-bogus"]);
    expect(args.unknownArgs).toContain("--bogus");
    expect(args.unknownArgs).toContain("--also-bogus");
  });

  it("captures --help / -h via the unknownArgs sentinel channel", () => {
    expect(parseArgs(["--help"]).unknownArgs).toContain("--help");
    expect(parseArgs(["-h"]).unknownArgs).toContain("--help");
  });
});

describe("himo-tui — resolveMaxFrames", () => {
  it("returns 1 when --once is set", () => {
    expect(resolveMaxFrames(baseCliArgs({ once: true, maxFrames: null }))).toBe(1);
  });

  it("returns 1 when --once dominates --max-frames", () => {
    expect(resolveMaxFrames(baseCliArgs({ once: true, maxFrames: 5 }))).toBe(1);
  });

  it("returns the --max-frames value when --once is absent", () => {
    expect(resolveMaxFrames(baseCliArgs({ once: false, maxFrames: 4 }))).toBe(4);
  });

  it("returns null when neither --once nor --max-frames is set", () => {
    expect(resolveMaxFrames(baseCliArgs({ once: false, maxFrames: null }))).toBeNull();
  });
});

// ---------- Phase 1 + Phase 2 mock snapshot render --------------------------

describe("himo-tui — mock snapshot render", () => {
  const snapshot = buildMockSnapshot({
    target: "http://127.0.0.1:8891",
    label: "himo-kl-joi",
  });
  const output = renderSnapshot(snapshot);

  it("first non-empty line is the READ-ONLY attestation banner", () => {
    const firstVisible =
      output.split("\n").find((l) => l.trim().length > 0) ?? "";
    expect(firstVisible).toContain(READ_ONLY_BANNER);
  });

  it("declares 'no POST / no inject / no mutation' in the banner", () => {
    expect(output).toContain("no POST");
    expect(output).toContain("no inject");
    expect(output).toContain("no mutation");
  });

  it("contains all seven panel headers in stable order (Phase 3 adds WS panel)", () => {
    const panels = [
      "JOI / OPC FLIGHT DECK",
      "RUNTIME",
      "OPC GPU",
      "MODEL STATE",
      "TOKEN THROUGHPUT",
      "01  OVERVIEW",
      "02  RUNTIME",
      "03  OPC / MODEL",
      "04  SAFETY",
      "FOOTER",
    ];
    let cursor = 0;
    for (const panel of panels) {
      const idx = output.indexOf(panel, cursor);
      expect(idx).toBeGreaterThanOrEqual(0);
      cursor = idx;
    }
  });

  it("renders WS panel as 'disabled' when ws is null in mock snapshot", () => {
    expect(output).toContain("status=disabled");
    expect(output).toContain("no --ws flag");
    expect(output).toContain("HTTP polling is the only data source");
  });

  it("renders the TopBar with target, label, source=mock, ISO timestamp", () => {
    expect(output).toContain("target=http://127.0.0.1:8891");
    expect(output).toContain("label=himo-kl-joi");
    expect(output).toContain("source=mock");
    expect(output).toMatch(/t=\d{4}-\d{2}-\d{2}T/);
  });

  it("renders the runtime health panel with target URL + service + status", () => {
    expect(output).toContain("target=http://127.0.0.1:8891");
    expect(output).toContain("service=joi-phase1-prototype");
    expect(output).toMatch(/status=200/);
    expect(output).toContain("last_error=");
  });

  it("renders all expected latest-signal field labels", () => {
    expect(output).toContain("interactionState");
    expect(output).toContain("proximity");
    expect(output).toContain("gaze");
    expect(output).toContain("posture");
    expect(output).toContain("speechPace");
    expect(output).toContain("voiceEnergy");
    expect(output).toContain("silence");
    expect(output).toContain("confidence");
  });

  it("renders the history count line with cap=5", () => {
    expect(output).toContain("count=5");
    expect(output).toContain("cap=5");
  });

  it("Phase 4A-iii: renders a confidence gauge bar after the confidence value", () => {
    expect(output).toMatch(/confidence\s+0\.60\s+\[/);
    expect(output).toMatch(/]\s+\d+%/);
  });

  it("legacy latency row (Phase 1 single-shot, stats=null)", () => {
    expect(output).toMatch(/current\s+last=\d+ms/);
    expect(output).toMatch(/health\s+last=\d+ms/);
    expect(output).toMatch(/latest\s+last=\d+ms/);
    expect(output).toMatch(/history\s+last=\d+ms/);
  });

  it("renders the Phase 2 footer (Ctrl+C quit + no mutation hotkey)", () => {
    expect(output).toContain("Ctrl+C quit");
    expect(output).toContain("all read-only");
    expect(output).toContain("no mutation hotkey");
  });

  it("Phase 4A-ii: footer advertises q/r/h/p hotkeys without breaking read-only wording", () => {
    expect(output).toContain("q quit");
    expect(output).toContain("r refresh");
    expect(output).toContain("h help");
    expect(output).toContain("p pause");
    // legacy substrings still present (asserted again here so this test
    // catches a regression that drops them while keeping the new four)
    expect(output).toContain("Ctrl+C quit");
    expect(output).toContain("all read-only");
    expect(output).toContain("no mutation hotkey");
  });

  it("Phase 4A-ii: default mock snapshot does NOT show the [PAUSED] indicator", () => {
    expect(output).not.toContain("[PAUSED]");
  });

  it("Phase 4A-ii: default mock snapshot does NOT render the help overlay", () => {
    expect(output).not.toContain("Help — toggle with [h]");
  });
});

// ---------- Global flight deck render ---------------------------------------

describe("himo-tui — global flight deck render", () => {
  const base = buildMockSnapshot({
    target: "http://127.0.0.1:8891",
    label: "himo-kl-joi",
  });
  const snapshot: Snapshot = {
    ...base,
    global: buildMockGlobalObservationFrame({
      capturedAtMs: base.capturedAtMs,
      profile: "himo-opc",
      target: base.target,
      label: base.label,
    }),
  };
  const output = renderSnapshot(snapshot, { forceWidth: 140 });

  it("renders five global pages including latency and evidence/safety", () => {
    expect(output).toContain("1 OVERVIEW");
    expect(output).toContain("2 VOICE PIPELINE");
    expect(output).toContain("3 OPC / MODELS");
    expect(output).toContain("4 LATENCY");
    expect(output).toContain("5 EVIDENCE");
    expect(output).toContain("[ 04  LATENCY  REMOTE TO LOCAL ]");
    expect(output).toContain("[ 05  EVIDENCE / SAFETY  READ ONLY ]");
  });

  it("renders all required remote-to-local latency matrix rows", () => {
    const labels = [
      "Win11 -> HIMO SSH",
      "Win11 -> HIMO runtime tunnel",
      "HIMO -> OPC SSH",
      "HIMO -> OPC Gemma service",
      "HIMO -> OPC ASR service",
      "HIMO -> OPC TTS service",
      "Win11 -> HIMO -> OPC Gemma",
      "Win11 -> public endpoint / Warp / Cloudflare proxy",
    ];
    for (const label of labels) expect(output).toContain(label);
    expect(output).toContain("p50=");
    expect(output).toContain("p95=");
    expect(output).toContain("max=");
  });

  it("renders model, tunnel, evidence, and safety summaries without raw secrets", () => {
    expect(output).toContain("gemma-4-31b-jang-crack-Q8_0");
    expect(output).toContain("mmproj");
    expect(output).toContain("tunnel");
    expect(output).toContain("WORKING_ON");
    expect(output).toContain("Walla WEM unread");
    expect(output).toContain("no recognize/synthesize");
    expect(output).not.toContain("sk-");
    expect(output).not.toContain("Authorization");
  });
});

// ---------- Phase 4A-ii — paused TopBar + help overlay rendering ------------

describe("himo-tui — Phase 4A-ii paused / help-overlay rendering", () => {
  const baseSnap = buildMockSnapshot({
    target: "http://127.0.0.1:8891",
    label: "himo-kl-joi",
  });

  it("renders [PAUSED] indicator inside the OVERVIEW panel when paused=true", () => {
    const paused = renderSnapshot({ ...baseSnap, paused: true });
    const lines = paused.split("\n");
    const topbarIdx = lines.findIndex((l) => l.includes("01  OVERVIEW"));
    const runtimeIdx = lines.findIndex((l) => l.includes("02  RUNTIME"));
    expect(topbarIdx).toBeGreaterThanOrEqual(0);
    expect(runtimeIdx).toBeGreaterThan(topbarIdx);
    const topbarBlock = lines.slice(topbarIdx, runtimeIdx).join("\n");
    expect(topbarBlock).toContain("[PAUSED]");
    expect(topbarBlock).toMatch(/press 'p' to resume/);
  });

  it("paused=true preserves the 7-panel order (overlay is NOT an 8th panel)", () => {
    const paused = renderSnapshot({ ...baseSnap, paused: true });
    const panels = [
      "JOI / OPC FLIGHT DECK",
      "RUNTIME",
      "OPC GPU",
      "MODEL STATE",
      "TOKEN THROUGHPUT",
      "01  OVERVIEW",
      "02  RUNTIME",
      "03  OPC / MODEL",
      "04  SAFETY",
      "FOOTER",
    ];
    let cursor = 0;
    for (const panel of panels) {
      const idx = paused.indexOf(panel, cursor);
      expect(idx).toBeGreaterThanOrEqual(0);
      cursor = idx;
    }
  });

  it("paused=false (default) does NOT show [PAUSED] anywhere", () => {
    const normal = renderSnapshot({ ...baseSnap, paused: false });
    expect(normal).not.toContain("[PAUSED]");
  });

  it("showHelp=true appends help overlay AFTER the FOOTER panel", () => {
    const withHelp = renderSnapshot({ ...baseSnap, showHelp: true });
    const helpIdx = withHelp.indexOf("Help — toggle with [h]");
    const footerIdx = withHelp.indexOf("FOOTER");
    expect(footerIdx).toBeGreaterThanOrEqual(0);
    expect(helpIdx).toBeGreaterThan(footerIdx);
  });

  it("help overlay contains all four hotkeys [q]/[r]/[h]/[p] and READ-ONLY reminder", () => {
    const withHelp = renderSnapshot({ ...baseSnap, showHelp: true });
    expect(withHelp).toContain("[q]");
    expect(withHelp).toContain("Ctrl+C");
    expect(withHelp).toContain("[r]");
    expect(withHelp).toContain("[h]");
    expect(withHelp).toContain("[p]");
    expect(withHelp).toContain("READ-ONLY");
    expect(withHelp).toContain("no POST");
    expect(withHelp).toContain("no inject");
    expect(withHelp).toContain("no mutation");
  });

  it("showHelp=true still preserves the 7-panel order BEFORE the overlay", () => {
    const withHelp = renderSnapshot({ ...baseSnap, showHelp: true });
    const panels = [
      "JOI / OPC FLIGHT DECK",
      "RUNTIME",
      "OPC GPU",
      "MODEL STATE",
      "TOKEN THROUGHPUT",
      "01  OVERVIEW",
      "02  RUNTIME",
      "03  OPC / MODEL",
      "04  SAFETY",
      "FOOTER",
    ];
    let cursor = 0;
    for (const panel of panels) {
      const idx = withHelp.indexOf(panel, cursor);
      expect(idx).toBeGreaterThanOrEqual(0);
      cursor = idx;
    }
  });

  it("paused + showHelp simultaneously: [PAUSED] in OVERVIEW AND overlay after FOOTER", () => {
    const both = renderSnapshot({
      ...baseSnap,
      paused: true,
      showHelp: true,
    });
    expect(both).toContain("[PAUSED]");
    expect(both).toContain("Help — toggle with [h]");
    expect(both).toContain("[q]");
  });
});

// ---------- redaction --------------------------------------------------------

describe("himo-tui — defensive redaction", () => {
  it("redacts sessionId / turnId / userId / token when present in signal", () => {
    const snapshot = buildMockSnapshot({
      target: "http://127.0.0.1:8891",
      label: "himo-kl-joi",
    });
    if (snapshot.latest.data?.signal) {
      snapshot.latest.data.signal.sessionId = "should-not-appear-session";
      snapshot.latest.data.signal.turnId = "should-not-appear-turn";
      snapshot.latest.data.signal.userId = "should-not-appear-user";
      snapshot.latest.data.signal.token = "should-not-appear-token";
    }
    const out = renderSnapshot(snapshot);
    expect(out).not.toContain("should-not-appear-session");
    expect(out).not.toContain("should-not-appear-turn");
    expect(out).not.toContain("should-not-appear-user");
    expect(out).not.toContain("should-not-appear-token");
    expect(out).toContain("[REDACTED]");
  });
});

// ---------- error-state ------------------------------------------------------

describe("himo-tui — error-state rendering", () => {
  it("renders 'unreachable' rows for each panel when fetch outcomes failed", () => {
    const errored: Snapshot = {
      ...buildMockSnapshot({
        target: "http://127.0.0.1:8891",
        label: "himo-kl-joi",
      }),
      source: "http",
      health: fail<HealthResponse>(null, 7, "ECONNREFUSED"),
      latest: fail<LatestResponse>(503, 12, "HTTP 503"),
      history: fail<HistoryResponse>(null, 11, "AbortError: timeout"),
      latencyLastMs: 12,
    };
    const out = renderSnapshot(errored);
    expect(out).toContain("unreachable");
    expect(out).toContain("ECONNREFUSED");
    expect(out).toContain("HTTP 503");
    expect(out).toContain("AbortError");
  });

  it("sanitizes ANSI escape sequences inside an error message", () => {
    const errored: Snapshot = {
      ...buildMockSnapshot({
        target: "http://127.0.0.1:8891",
        label: "himo-kl-joi",
      }),
      source: "http",
      health: fail<HealthResponse>(null, 7, "\u001b[31mFAKE_BANNER\u001b[0m"),
      latest: fail<LatestResponse>(null, 7, "x"),
      history: fail<HistoryResponse>(null, 7, "x"),
      latencyLastMs: 7,
    };
    const out = renderSnapshot(errored);
    // The literal ESC sequence must be stripped (cannot reach stdout).
    expect(out).not.toContain("\u001b[31m");
    expect(out).toContain("FAKE_BANNER");
  });
});

// ---------- StatsTracker -----------------------------------------------------

describe("himo-tui — StatsTracker (Phase 2)", () => {
  it("computes min / max / avg per endpoint and accumulates frames", () => {
    const t = new StatsTracker();
    t.recordFrame({
      health: ok({}, 10),
      latest: ok({}, 20),
      history: ok({}, 30),
      historyFetched: true,
      nowMs: 1000,
    });
    t.recordFrame({
      health: ok({}, 30),
      latest: ok({}, 40),
      history: ok({}, 30),
      historyFetched: false, // history cache hit; should NOT be sampled
      nowMs: 1200,
    });
    t.recordFrame({
      health: ok({}, 20),
      latest: ok({}, 60),
      history: ok({}, 50),
      historyFetched: true,
      nowMs: 1400,
    });

    const s = t.snapshot();
    expect(s.frames).toBe(3);

    expect(s.health.samples).toBe(3);
    expect(s.health.min).toBe(10);
    expect(s.health.max).toBe(30);
    expect(s.health.avg).toBe(20);

    expect(s.latest.samples).toBe(3);
    expect(s.latest.min).toBe(20);
    expect(s.latest.max).toBe(60);
    expect(s.latest.avg).toBe(40);

    // history was only sampled twice (frame 1 + frame 3); cache hit on frame 2 skipped
    expect(s.history.samples).toBe(2);
    expect(s.history.min).toBe(30);
    expect(s.history.max).toBe(50);
    expect(s.history.avg).toBe(40);
  });

  it("counts errors and identifies abort/timeout-like errors", () => {
    const t = new StatsTracker();
    t.recordFrame({
      health: fail({}, 10, "ECONNREFUSED"),
      latest: fail({}, 10, "AbortError: signal aborted"),
      history: fail({}, 10, "fetch failed (timeout)"),
      historyFetched: true,
      nowMs: 1000,
    });
    const s = t.snapshot();
    expect(s.errorCount).toBe(3);
    expect(s.timeoutCount).toBe(2);
    expect(s.lastSuccessAtMs).toBeNull();
  });

  it("sets lastSuccessAtMs only when all three outcomes succeed", () => {
    const t = new StatsTracker();
    t.recordFrame({
      health: ok({}, 5),
      latest: ok({}, 5),
      history: ok({}, 5),
      historyFetched: true,
      nowMs: 7777,
    });
    expect(t.snapshot().lastSuccessAtMs).toBe(7777);

    t.recordFrame({
      health: ok({}, 5),
      latest: fail({}, 5, "boom"),
      history: ok({}, 5),
      historyFetched: false,
      nowMs: 8888,
    });
    // failure frame must NOT advance lastSuccessAtMs.
    expect(t.snapshot().lastSuccessAtMs).toBe(7777);
  });

  it("Phase 4A-iii: each endpoint snapshot exposes a rolling recentMs window capped at 24 samples", () => {
    const t = new StatsTracker();
    for (let i = 0; i < 30; i++) {
      t.recordFrame({
        health: ok({}, 10 + i),
        latest: ok({}, 20 + i),
        history: ok({}, 30 + i),
        historyFetched: true,
        nowMs: 1000 + i,
      });
    }
    const s = t.snapshot();
    expect(s.health.recentMs.length).toBe(24);
    expect(s.latest.recentMs.length).toBe(24);
    expect(s.history.recentMs.length).toBe(24);
    // tail-biased: the last sample of the window must equal the most recent record (10 + 29 = 39 for health)
    expect(s.health.recentMs[s.history.recentMs.length - 1]).toBe(39);
    expect(s.latest.recentMs[s.latest.recentMs.length - 1]).toBe(49);
    expect(s.history.recentMs[s.history.recentMs.length - 1]).toBe(59);
    // the first sample of the 24-element window is the 6th record (index 6 in [0..29]): 10+6=16 for health
    expect(s.health.recentMs[0]).toBe(16);
    // mutating the returned array must not feed back into the tracker (defensive copy)
    s.health.recentMs.push(99999);
    expect(t.snapshot().health.recentMs.length).toBe(24);
  });

  it("Phase 4A-iii: a fresh tracker yields an empty recentMs window", () => {
    const t = new StatsTracker();
    const s = t.snapshot();
    expect(s.health.recentMs).toEqual([]);
    expect(s.latest.recentMs).toEqual([]);
    expect(s.history.recentMs).toEqual([]);
  });
});

// ---------- Global latency matrix stats -------------------------------------

describe("himo-tui — global latency matrix stats", () => {
  it("keeps a bounded rolling window and computes p50 / p95 / max", () => {
    const tracker = createLatencyMatrixTracker(3);
    tracker.record({
      id: "gemma",
      label: "HIMO -> OPC Gemma service",
      status: "ok",
      tcpConnectMs: 10,
      httpHealthMs: 20,
      wsRttMs: null,
      sshProbeMs: null,
      errorClass: null,
      lastOkAt: 1000,
    });
    tracker.record({
      id: "gemma",
      label: "HIMO -> OPC Gemma service",
      status: "ok",
      tcpConnectMs: 20,
      httpHealthMs: 40,
      wsRttMs: null,
      sshProbeMs: null,
      errorClass: null,
      lastOkAt: 2000,
    });
    const row = tracker.record({
      id: "gemma",
      label: "HIMO -> OPC Gemma service",
      status: "degraded",
      tcpConnectMs: 30,
      httpHealthMs: 60,
      wsRttMs: null,
      sshProbeMs: null,
      errorClass: "HTTP_503",
      lastOkAt: 2000,
    });
    expect(row.p50).toBe(40);
    expect(row.p95).toBe(60);
    expect(row.max).toBe(60);
    expect(row.samples).toBe(3);

    const tail = tracker.record({
      id: "gemma",
      label: "HIMO -> OPC Gemma service",
      status: "ok",
      tcpConnectMs: 5,
      httpHealthMs: 5,
      wsRttMs: null,
      sshProbeMs: null,
      errorClass: null,
      lastOkAt: 3000,
    });
    expect(tail.samples).toBe(3);
    expect(tail.p50).toBe(40);
    expect(tail.max).toBe(60);
  });
});

// ---------- pollLoop ---------------------------------------------------------

function spyMockFetcher(): {
  fetcher: SnapshotFetcher;
  counts: { health: number; latest: number; history: number };
} {
  const base = createMockFetcher();
  const counts = { health: 0, latest: 0, history: 0 };
  const fetcher: SnapshotFetcher = {
    getHealth: async () => {
      counts.health += 1;
      return base.getHealth();
    },
    getLatest: async () => {
      counts.latest += 1;
      return base.getLatest();
    },
    getHistory: async () => {
      counts.history += 1;
      return base.getHistory();
    },
  };
  return { fetcher, counts };
}

describe("himo-tui — runPollLoop (Phase 2)", () => {
  it("renders exactly maxFrames frames and stops cleanly", async () => {
    const { fetcher, counts } = spyMockFetcher();
    const writes: string[] = [];
    const sleeps: number[] = [];
    const frames: Snapshot[] = [];
    let now = 1_000_000;

    await runPollLoop({
      args: baseCliArgs({
        intervalMs: 200,
        historyIntervalMs: 1000,
        maxFrames: 3,
      }),
      fetcher,
      maxFrames: 3,
      clock: () => now,
      sleeper: async (ms) => {
        sleeps.push(ms);
        now += ms;
      },
      writer: (s) => writes.push(s),
      onFrame: (snapshot) => frames.push(snapshot),
    });

    expect(frames.length).toBe(3);
    expect(sleeps.length).toBe(2); // no sleep after the final frame
    expect(sleeps.every((ms) => ms === 200)).toBe(true);

    expect(counts.health).toBe(3);
    expect(counts.latest).toBe(3);
    // history fetched at frame 0 (initial) and at frame 5+ (200ms*5=1000ms); within 3 frames at 200ms cadence
    // -> first fetch frame 0; next eligible at now>=1000ms; second fetch happens at frame index 5 only,
    //    so within maxFrames=3 only ONE history fetch happens.
    expect(counts.history).toBe(1);

    // Stats reflect the cache-vs-fetch split.
    const last = frames[frames.length - 1];
    expect(last.stats).not.toBeNull();
    expect(last.stats!.frames).toBe(3);
    expect(last.stats!.health.samples).toBe(3);
    expect(last.stats!.latest.samples).toBe(3);
    expect(last.stats!.history.samples).toBe(1);
  });

  it("uses ANSI clear-screen by default and a separator under --no-clear", async () => {
    const { fetcher } = spyMockFetcher();
    const writesClear: string[] = [];
    const writesNoClear: string[] = [];

    await runPollLoop({
      args: baseCliArgs({ noClear: false, maxFrames: 2, intervalMs: 1 }),
      fetcher,
      maxFrames: 2,
      sleeper: async () => undefined,
      writer: (s) => writesClear.push(s),
    });
    expect(writesClear.some((s) => s.startsWith("\x1b[2J\x1b[H"))).toBe(true);

    const fr2 = spyMockFetcher();
    await runPollLoop({
      args: baseCliArgs({ noClear: true, maxFrames: 2, intervalMs: 1 }),
      fetcher: fr2.fetcher,
      maxFrames: 2,
      sleeper: async () => undefined,
      writer: (s) => writesNoClear.push(s),
    });
    expect(writesNoClear.some((s) => s.includes("═"))).toBe(true);
    expect(writesNoClear.every((s) => !s.startsWith("\x1b[2J"))).toBe(true);
  });

  it("history cache reuse: subsequent frames reuse the prior history when interval not elapsed", async () => {
    const { fetcher, counts } = spyMockFetcher();
    let now = 1_000_000;
    await runPollLoop({
      args: baseCliArgs({
        intervalMs: 100,
        historyIntervalMs: 1000,
        maxFrames: 4,
      }),
      fetcher,
      maxFrames: 4,
      clock: () => now,
      sleeper: async (ms) => {
        now += ms;
      },
      writer: () => undefined,
    });
    // history fetched at frame 0; next eligible at +1000ms (frame 10+);
    // within maxFrames=4 at 100ms cadence (300ms total elapsed) only 1 history fetch.
    expect(counts.history).toBe(1);
    expect(counts.health).toBe(4);
    expect(counts.latest).toBe(4);
  });

  it("--once (maxFrames=1) renders exactly one frame and does not sleep", async () => {
    const { fetcher } = spyMockFetcher();
    const sleeps: number[] = [];
    const frames: Snapshot[] = [];

    await runPollLoop({
      args: baseCliArgs({ once: true, maxFrames: 1 }),
      fetcher,
      maxFrames: 1,
      sleeper: async (ms) => {
        sleeps.push(ms);
      },
      writer: () => undefined,
      onFrame: (snapshot) => frames.push(snapshot),
    });
    expect(frames.length).toBe(1);
    expect(sleeps.length).toBe(0);
    expect(frames[0].stats!.frames).toBe(1);
  });

  it("rendered frame text still declares READ-ONLY banner and history cap=5", async () => {
    const { fetcher } = spyMockFetcher();
    const writes: string[] = [];
    await runPollLoop({
      args: baseCliArgs({ noClear: true, maxFrames: 1 }),
      fetcher,
      maxFrames: 1,
      sleeper: async () => undefined,
      writer: (s) => writes.push(s),
    });
    const blob = writes.join("");
    expect(blob).toContain(READ_ONLY_BANNER);
    expect(blob).toContain("count=5");
    expect(blob).toContain("cap=5");
  });

  it("threads a global observation frame into rendered output", async () => {
    const { fetcher } = spyMockFetcher();
    const writes: string[] = [];
    await runPollLoop({
      args: baseCliArgs({ profile: "himo-opc", noClear: true, maxFrames: 1 }),
      fetcher,
      maxFrames: 1,
      sleeper: async () => undefined,
      writer: (s) => writes.push(s),
      globalFrameProvider: async (snapshot) =>
        buildMockGlobalObservationFrame({
          capturedAtMs: snapshot.capturedAtMs,
          profile: "himo-opc",
          target: snapshot.target,
          label: snapshot.label,
        }),
    });
    const blob = writes.join("");
    expect(blob).toContain("[ 04  LATENCY  REMOTE TO LOCAL ]");
    expect(blob).toContain("Win11 -> HIMO -> OPC Gemma");
    expect(blob).toContain("Walla WEM unread");
  });

  it("Phase 4A-iii: stats!=null current line carries a gauge bar after last=Xms", async () => {
    const { fetcher } = spyMockFetcher();
    const writes: string[] = [];
    await runPollLoop({
      args: baseCliArgs({ noClear: true, maxFrames: 1 }),
      fetcher,
      maxFrames: 1,
      sleeper: async () => undefined,
      writer: (s) => writes.push(s),
    });
    const blob = writes.join("");
    expect(blob).toMatch(/current\s+last=\d+ms\s+\[/);
    expect(blob).toMatch(/]\s+\d+%/);
  });

  it("Phase 4A-iii: stats!=null endpoint lines preserve last/min/max/avg/n and add a sparkline tail", async () => {
    const { fetcher } = spyMockFetcher();
    const writes: string[] = [];
    await runPollLoop({
      args: baseCliArgs({ noClear: true, maxFrames: 1 }),
      fetcher,
      maxFrames: 1,
      sleeper: async () => undefined,
      writer: (s) => writes.push(s),
    });
    const blob = writes.join("");
    // legacy fields preserved on each of the three endpoint lines
    expect(blob).toMatch(/health\s+last=\d+ms\s+min=\d+ms\s+max=\d+ms\s+avg=\d+ms\s+n=\d+/);
    expect(blob).toMatch(/latest\s+last=\d+ms\s+min=\d+ms\s+max=\d+ms\s+avg=\d+ms\s+n=\d+/);
    expect(blob).toMatch(/history\s+last=\d+ms\s+min=\d+ms\s+max=\d+ms\s+avg=\d+ms\s+n=\d+/);
    // at least one sparkline glyph (U+2581..U+2588) appears in the rendered blob
    expect(blob).toMatch(/[\u2581-\u2588]/);
  });

  // ---- Phase 4A-ii — UiState / wakeup integration -------------------------

  it("Phase 4A-ii: uiState.shouldQuit aborts the loop after the current paint", async () => {
    const { fetcher, counts } = spyMockFetcher();
    const uiState: UiState = {
      paused: false,
      showHelp: false,
      shouldQuit: false,
    };
    const wakeup = createWakeupSignal();
    let frames = 0;
    await runPollLoop({
      args: baseCliArgs({ noClear: true, maxFrames: 10, intervalMs: 1 }),
      fetcher,
      maxFrames: 10,
      sleeper: async () => undefined,
      writer: () => undefined,
      uiState,
      waitForWake: () => wakeup.waitForWake(),
      onFrame: (_snap, idx) => {
        frames += 1;
        if (idx === 1) {
          uiState.shouldQuit = true;
          wakeup.wake();
        }
      },
    });
    // frame 0 paints, frame 1 paints + flips shouldQuit + wakes,
    // post-frame check at the top of iter-3 sees shouldQuit -> return.
    expect(frames).toBe(2);
    expect(counts.health).toBe(2);
    expect(counts.latest).toBe(2);
  });

  it("Phase 4A-ii: uiState.paused suspends fetcher calls AND stats.recordFrame", async () => {
    const { fetcher, counts } = spyMockFetcher();
    const uiState: UiState = {
      paused: false,
      showHelp: false,
      shouldQuit: false,
    };
    const wakeup = createWakeupSignal();
    const frameStats: Array<number> = [];
    await runPollLoop({
      args: baseCliArgs({ noClear: true, maxFrames: 4, intervalMs: 1 }),
      fetcher,
      maxFrames: 4,
      sleeper: async () => undefined,
      writer: () => undefined,
      uiState,
      waitForWake: () => wakeup.waitForWake(),
      onFrame: (snap, idx) => {
        frameStats.push(snap.stats?.frames ?? -1);
        if (idx === 0) {
          uiState.paused = true;
          wakeup.wake();
        }
      },
    });
    // Frame 0 fetched normally (counts each = 1). Frames 1/2/3 are paused →
    // no fetcher call, no stats.recordFrame, snapshot.paused === true.
    expect(counts.health).toBe(1);
    expect(counts.latest).toBe(1);
    expect(counts.history).toBe(1);
    // stats.frames must stay at 1 across the paused frames
    expect(frameStats).toEqual([1, 1, 1, 1]);
  });

  it("Phase 4A-ii: paused snapshot carries paused=true and reuses prior fetched fields", async () => {
    const { fetcher } = spyMockFetcher();
    const uiState: UiState = {
      paused: false,
      showHelp: false,
      shouldQuit: false,
    };
    const wakeup = createWakeupSignal();
    const frames: Snapshot[] = [];
    await runPollLoop({
      args: baseCliArgs({ noClear: true, maxFrames: 3, intervalMs: 1 }),
      fetcher,
      maxFrames: 3,
      sleeper: async () => undefined,
      writer: () => undefined,
      uiState,
      waitForWake: () => wakeup.waitForWake(),
      onFrame: (snap, idx) => {
        frames.push(snap);
        if (idx === 0) {
          uiState.paused = true;
          wakeup.wake();
        }
      },
    });
    expect(frames[0].paused).toBe(false);
    expect(frames[1].paused).toBe(true);
    expect(frames[2].paused).toBe(true);
    // Reused field: health / latest are the same objects as frame 0.
    expect(frames[1].health).toBe(frames[0].health);
    expect(frames[1].latest).toBe(frames[0].latest);
    expect(frames[1].history).toBe(frames[0].history);
    // Phase 4A-v hotfix: capturedAtMs is now FROZEN across paused
    // iterations (not refreshed each frame). Freezing it is what makes
    // the rendered output byte-stable, which the paint-dedup
    // short-circuit relies on to eliminate the per-tick clear-screen
    // flicker. The `[PAUSED]` indicator in the TopBar communicates
    // that the view (including `t=…`) is frozen; resume restores
    // live timestamps on the next non-paused frame.
    expect(frames[1].capturedAtMs).toBe(frames[0].capturedAtMs);
    expect(frames[2].capturedAtMs).toBe(frames[0].capturedAtMs);
  });

  it("Phase 4A-v hotfix: paused frames AFTER the transition skip paintFrame (no clear-screen flicker)", async () => {
    const { fetcher } = spyMockFetcher();
    const uiState: UiState = {
      paused: false,
      showHelp: false,
      shouldQuit: false,
    };
    const wakeup = createWakeupSignal();
    const writes: string[] = [];
    let composed = 0;
    await runPollLoop({
      args: baseCliArgs({ noClear: false, maxFrames: 4, intervalMs: 1 }),
      fetcher,
      maxFrames: 4,
      sleeper: async () => undefined,
      writer: (s) => writes.push(s),
      uiState,
      waitForWake: () => wakeup.waitForWake(),
      onFrame: (_snap, idx) => {
        composed += 1;
        if (idx === 0) {
          uiState.paused = true;
          wakeup.wake();
        }
      },
    });
    // 4 composed frames: frame 0 (live), frame 1 (paused transition),
    // frame 2 (paused, identical → skip), frame 3 (paused, identical
    // → skip). Two paintFrame calls expected: live + paused-transition.
    expect(composed).toBe(4);
    // each paint contributes exactly one write under default (clear)
    // paint mode — `${CSI_CLEAR}${rendered}\n`. So writes.length === paints.
    expect(writes.length).toBe(2);
    // frame 0 paint MUST carry the CSI 2J clear-screen prefix (first
    // paint of a session does one-time alt-buffer setup, see
    // screen.ts:paintFrame).
    expect(writes[0].startsWith("\x1b[2J\x1b[H")).toBe(true);
    // frame 1 (paused transition) uses the Phase 4A-v smooth-redraw
    // path: CSI H (cursor home, NO CSI 2J clear) so the terminal does
    // not blink between live → paused. This is the "no flicker"
    // requirement Owner asked for.
    expect(writes[1].startsWith("\x1b[H")).toBe(true);
    expect(writes[1].startsWith("\x1b[2J")).toBe(false);
    // crucially: no THIRD paint was issued for frames 2 and 3.
  });

  it("Phase 4A-v hotfix: under --no-clear, identical paused frames do NOT emit duplicate separators", async () => {
    const { fetcher } = spyMockFetcher();
    const uiState: UiState = {
      paused: false,
      showHelp: false,
      shouldQuit: false,
    };
    const wakeup = createWakeupSignal();
    const writes: string[] = [];
    await runPollLoop({
      args: baseCliArgs({ noClear: true, maxFrames: 4, intervalMs: 1 }),
      fetcher,
      maxFrames: 4,
      sleeper: async () => undefined,
      writer: (s) => writes.push(s),
      uiState,
      waitForWake: () => wakeup.waitForWake(),
      onFrame: (_snap, idx) => {
        if (idx === 0) {
          uiState.paused = true;
          wakeup.wake();
        }
      },
    });
    // Under --no-clear, each paint produces TWO writes for non-first
    // frames (separator + content). With dedup: only the live frame
    // and the paused-transition frame paint → 1 + 2 = 3 writes.
    // (Frame 0: rendered content only. Frame 1: separator + rendered.)
    expect(writes.length).toBe(3);
    const separators = writes.filter((s) => s.includes("═"));
    // Exactly one separator: between frame 0 (live) and frame 1
    // (paused transition). Frames 2 and 3 are deduped, so no
    // separator is emitted for them.
    expect(separators.length).toBe(1);
  });

  it("Phase 4A-v hotfix: toggling showHelp while paused re-paints (render differs)", async () => {
    const { fetcher } = spyMockFetcher();
    const uiState: UiState = {
      paused: false,
      showHelp: false,
      shouldQuit: false,
    };
    const wakeup = createWakeupSignal();
    const writes: string[] = [];
    await runPollLoop({
      args: baseCliArgs({ noClear: false, maxFrames: 5, intervalMs: 1 }),
      fetcher,
      maxFrames: 5,
      sleeper: async () => undefined,
      writer: (s) => writes.push(s),
      uiState,
      waitForWake: () => wakeup.waitForWake(),
      onFrame: (_snap, idx) => {
        if (idx === 0) {
          uiState.paused = true;
          wakeup.wake();
        } else if (idx === 2) {
          uiState.showHelp = true;
          wakeup.wake();
        }
      },
    });
    // 3 paints expected: frame 0 (live), frame 1 (paused transition),
    // frame 3 (paused + help overlay added → render differs again).
    // Frame 2 paints? Let me re-check — idx===2 sets showHelp at end of
    // frame 2 onFrame; frame 2 itself paints based on uiState seen at
    // top of iteration (still showHelp=false). So frames 0,1,3 paint
    // and frames 2,4 dedup.
    // Actually frame 2 sees showHelp=false (set in this iteration's
    // onFrame AFTER paint). Frame 2 render === frame 1 render → dedup.
    // Then onFrame sets showHelp=true, wake. Frame 3 sees showHelp=true
    // → render includes help overlay → differs → paint.
    // Frame 4 sees showHelp=true (no change) → render === frame 3 → dedup.
    expect(writes.length).toBe(3);
    // last paint must include the help overlay marker.
    expect(writes[2]).toContain("Help — toggle with [h]");
  });

  it("Phase 4A-ii: uiState.showHelp is threaded into snapshot.showHelp every frame", async () => {
    const { fetcher } = spyMockFetcher();
    const uiState: UiState = {
      paused: false,
      showHelp: true,
      shouldQuit: false,
    };
    const frames: Snapshot[] = [];
    await runPollLoop({
      args: baseCliArgs({ noClear: true, maxFrames: 2, intervalMs: 1 }),
      fetcher,
      maxFrames: 2,
      sleeper: async () => undefined,
      writer: () => undefined,
      uiState,
      onFrame: (snap) => frames.push(snap),
    });
    expect(frames.every((s) => s.showHelp === true)).toBe(true);
  });

  it("Phase 4A-ii: wakeup signal cuts the inter-frame sleep short (refresh path)", async () => {
    const { fetcher } = spyMockFetcher();
    const uiState: UiState = {
      paused: false,
      showHelp: false,
      shouldQuit: false,
    };
    const wakeup = createWakeupSignal();
    const sleepers: Array<{ ms: number; resolved: boolean }> = [];
    const neverResolveSleeper = (ms: number): Promise<void> => {
      const rec = { ms, resolved: false };
      sleepers.push(rec);
      return new Promise<void>(() => {
        // never resolves — only the wakeup arm of the race can win
      });
    };
    let frames = 0;
    await runPollLoop({
      args: baseCliArgs({ noClear: true, maxFrames: 3, intervalMs: 60_000 }),
      fetcher,
      maxFrames: 3,
      sleeper: neverResolveSleeper,
      writer: () => undefined,
      uiState,
      waitForWake: () => wakeup.waitForWake(),
      onFrame: () => {
        frames += 1;
        // wake AFTER paint and BEFORE the next race begins; the wake is
        // latched as `pending` and the next waitForWake() consumes it.
        wakeup.wake();
      },
    });
    expect(frames).toBe(3);
    // Two inter-frame sleeps (between frame 0/1 and 1/2) were initiated
    // but neither resolved naturally — wakeup won the race both times.
    expect(sleepers.length).toBe(2);
    expect(sleepers.every((s) => s.resolved === false)).toBe(true);
  });

  it("Phase 4A-ii: resize-style wakeup from outside the loop also cuts the sleep short", async () => {
    const { fetcher } = spyMockFetcher();
    const uiState: UiState = {
      paused: false,
      showHelp: false,
      shouldQuit: false,
    };
    const wakeup = createWakeupSignal();
    const slowSleeper = (_ms: number): Promise<void> =>
      new Promise<void>(() => {
        // never resolves
      });
    let frames = 0;
    const run = runPollLoop({
      args: baseCliArgs({ noClear: true, maxFrames: 3, intervalMs: 60_000 }),
      fetcher,
      maxFrames: 3,
      sleeper: slowSleeper,
      writer: () => undefined,
      uiState,
      waitForWake: () => wakeup.waitForWake(),
      onFrame: () => {
        frames += 1;
      },
    });
    // Pump: each setImmediate tick we wake() once, simulating a resize
    // event firing during the inter-frame sleep. Within a handful of
    // ticks the loop should reach maxFrames=3 and resolve.
    for (let i = 0; i < 20 && frames < 3; i++) {
      await new Promise<void>((r) => setImmediate(r));
      wakeup.wake();
    }
    await run;
    expect(frames).toBe(3);
  });

  it("Phase 4A-ii: createWakeupSignal latches a pre-wait wake and resolves a post-wait wake", async () => {
    const w = createWakeupSignal();
    // pre-wait wake is latched and immediately consumed by the next waitForWake
    w.wake();
    await w.waitForWake(); // resolves synchronously
    // subsequent waitForWake has no pending → returns an unresolved promise
    let resolved = false;
    const p = w.waitForWake().then(() => {
      resolved = true;
    });
    await new Promise<void>((r) => setImmediate(r));
    expect(resolved).toBe(false);
    w.wake();
    await p;
    expect(resolved).toBe(true);
  });

  it("Phase 4A-ii: createWakeupSignal coalesces multiple pre-wait wakes into one consumption", async () => {
    const w = createWakeupSignal();
    w.wake();
    w.wake();
    w.wake();
    await w.waitForWake();
    let resolved = false;
    const p = w.waitForWake().then(() => {
      resolved = true;
    });
    await new Promise<void>((r) => setImmediate(r));
    expect(resolved).toBe(false);
    w.wake();
    await p;
    expect(resolved).toBe(true);
  });
});

// ---------- Phase 4A-ii — shouldEnableInteractive gate ----------------------

describe("himo-tui — Phase 4A-ii shouldEnableInteractive gate", () => {
  // NOTE: vitest runs stdin/stdout as non-TTY pipes, so every test in
  // this file naturally satisfies the "negative" branches of the gate.
  // Positive-branch coverage (real TTY) is covered by the manual
  // interactive smoke test in WP-A5-PHASE-4A-ii kickoff.

  it("returns false in vitest (non-TTY stdin/stdout)", () => {
    expect(shouldEnableInteractive(baseCliArgs({ noInteractive: false }))).toBe(
      false,
    );
  });

  it("returns false when --no-interactive is set", () => {
    expect(shouldEnableInteractive(baseCliArgs({ noInteractive: true }))).toBe(
      false,
    );
  });

  it("returns false when --once is set", () => {
    expect(
      shouldEnableInteractive(baseCliArgs({ once: true, noInteractive: false })),
    ).toBe(false);
  });

  it("returns false when --max-frames is set", () => {
    expect(
      shouldEnableInteractive(
        baseCliArgs({ maxFrames: 5, noInteractive: false }),
      ),
    ).toBe(false);
  });

  it("returns false when --no-clear is set", () => {
    expect(
      shouldEnableInteractive(
        baseCliArgs({ noClear: true, noInteractive: false }),
      ),
    ).toBe(false);
  });
});

// ---------- read-only source-grep guarantee ---------------------------------

describe("himo-tui — source-grep read-only invariants", () => {
  const mutationVerbs = [/method:\s*"POST"/, /method:\s*"PUT"/, /method:\s*"DELETE"/, /method:\s*"PATCH"/];

  it("http.ts does not contain any mutation-verb HTTP request", () => {
    const src = readFileSync(resolve(SRC_TUI, "http.ts"), "utf8");
    for (const pat of mutationVerbs) {
      expect(src).not.toMatch(pat);
    }
  });

  it("poller.ts does not contain any mutation-verb HTTP request", () => {
    const src = readFileSync(resolve(SRC_TUI, "poller.ts"), "utf8");
    for (const pat of mutationVerbs) {
      expect(src).not.toMatch(pat);
    }
    // also reject any fetch() call inside the poller; it must go through the fetcher abstraction.
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });

  it("mock.ts and index.ts do not contain any mutation-verb HTTP request", () => {
    for (const f of [
      "mock.ts",
      "index.ts",
      "stats.ts",
      "screen.ts",
      "render.ts",
      "ws.ts",
      "global.ts",
      // Phase 4A-vi: sparkline.ts is a pure rendering helper (no
      // network, no fs, no stdin / stdout side-effect) — verify the
      // mutation-verb invariant continues to hold after the
      // `coloredSparkline` addition.
      "sparkline.ts",
    ]) {
      const src = readFileSync(resolve(SRC_TUI, f), "utf8");
      for (const pat of mutationVerbs) {
        expect(src).not.toMatch(pat);
      }
    }
  });

  it("global.ts keeps shell probes on a read-only allowlist", () => {
    const src = readFileSync(resolve(SRC_TUI, "global.ts"), "utf8");
    expect(src).toContain("READ_ONLY_SSH_COMMANDS");
    expect(src).not.toMatch(/\bkill\b/);
    expect(src).not.toMatch(/\brestart\b/);
    expect(src).not.toMatch(/\brm\s+-/);
    expect(src).not.toMatch(/docker\s+exec/);
    expect(src).not.toMatch(/tmux\s+kill/);
    expect(src).not.toMatch(/\bwriteFileSync\b/);
  });

  it("Phase 4A-vi: sparkline.ts contains NO fetch / socket.send / write call sites", () => {
    const src = readFileSync(resolve(SRC_TUI, "sparkline.ts"), "utf8");
    // sparkline.ts is supposed to be pure string utility — no network,
    // no WS, no stdout, no fs.
    expect(src).not.toMatch(/\bfetch\s*\(/);
    expect(src).not.toMatch(/\.send\s*\(/);
    expect(src).not.toMatch(/process\.stdout\.write\s*\(/);
    expect(src).not.toMatch(/\bwriteFileSync\b/);
    expect(src).not.toMatch(/\brequire\s*\(\s*["']http/);
    expect(src).not.toMatch(/\brequire\s*\(\s*["']ws/);
  });

  // ---- Phase 4A-ii — input.ts / resize.ts read-only invariants ------------

  it("input.ts contains NO mutation-verb HTTP method literals", () => {
    const src = readFileSync(resolve(SRC_TUI, "input.ts"), "utf8");
    for (const pat of mutationVerbs) {
      expect(src).not.toMatch(pat);
    }
    // also no raw fetch() call sites — the controller is pure stdin
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });

  it("resize.ts contains NO mutation-verb HTTP method literals", () => {
    const src = readFileSync(resolve(SRC_TUI, "resize.ts"), "utf8");
    for (const pat of mutationVerbs) {
      expect(src).not.toMatch(pat);
    }
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });

  it("input.ts / resize.ts contain NO WS mutation-verb literals", () => {
    const forbiddenLiterals = [
      "start_session",
      "inject_text_turn",
      "audio_chunk",
      "set_mode",
      "barge_in",
      "inject_text",
    ];
    for (const f of ["input.ts", "resize.ts"]) {
      const src = readFileSync(resolve(SRC_TUI, f), "utf8");
      for (const verb of forbiddenLiterals) {
        expect(src.includes(verb)).toBe(false);
      }
    }
  });

  it("input.ts contains NO socket.send / process.stdout.write / fs write call sites", () => {
    const src = readFileSync(resolve(SRC_TUI, "input.ts"), "utf8");
    // input.ts is supposed to be pure stdin-side; it must not call back
    // into stdout, into the WS socket, or into the filesystem.
    expect(src).not.toMatch(/\.send\s*\(/);
    expect(src).not.toMatch(/process\.stdout\.write\s*\(/);
    expect(src).not.toMatch(/\bwriteFileSync\b/);
  });

  it("resize.ts contains NO socket.send / process.stdout.write / fs write call sites", () => {
    const src = readFileSync(resolve(SRC_TUI, "resize.ts"), "utf8");
    expect(src).not.toMatch(/\.send\s*\(/);
    expect(src).not.toMatch(/process\.stdout\.write\s*\(/);
    expect(src).not.toMatch(/\bwriteFileSync\b/);
  });

  // ---- Phase 3 — WS mutation-verb grep -------------------------------------

  it("ws.ts contains NO WS mutation-verb literals (start_session / inject_text_turn / audio_chunk / set_mode / barge_in / inject_text)", () => {
    const src = readFileSync(resolve(SRC_TUI, "ws.ts"), "utf8");
    // The verbs MUST NOT appear as string literals (i.e. quoted) anywhere in
    // ws.ts — that is what would let a `socket.send()` smuggle them onto the
    // wire. Doc references and comments are also rejected to keep the closed
    // set unambiguous.
    const forbiddenLiterals = [
      "start_session",
      "inject_text_turn",
      "audio_chunk",
      "set_mode",
      "barge_in",
      "inject_text",
    ];
    for (const verb of forbiddenLiterals) {
      expect(src.includes(verb)).toBe(false);
    }
  });

  it("index.ts does not contain any WS mutation-verb literals either", () => {
    const src = readFileSync(resolve(SRC_TUI, "index.ts"), "utf8");
    const forbiddenLiterals = ["start_session", "inject_text_turn", "audio_chunk", "set_mode", "barge_in"];
    for (const verb of forbiddenLiterals) {
      expect(src.includes(verb)).toBe(false);
    }
  });

  it("ws.ts contains exactly ONE socket.send call site (the debug_snapshot path)", () => {
    const src = readFileSync(resolve(SRC_TUI, "ws.ts"), "utf8");
    const sendCalls = src.match(/\.send\s*\(/g) ?? [];
    // exactly one allowed; we never expose a generic helper that lets other
    // verbs reach the wire.
    expect(sendCalls.length).toBe(1);
  });

  it("WS_ALLOWED_OUTGOING_TYPES is the closed-set whitelist of WS verbs", () => {
    expect(WS_ALLOWED_OUTGOING_TYPES).toEqual(["debug_snapshot"] as const);
  });
});

// ---------- Phase 3 — sanitizer / redactor unit tests -----------------------

describe("himo-tui — Phase 3 redaction + error sanitization", () => {
  it("redactSessionId truncates to last 4 chars with leading ellipsis", () => {
    expect(redactSessionId("session-abcdef0123")).toBe("…0123");
    expect(redactSessionId("xyz")).toBe("[REDACTED]");
  });

  it("sanitizeError strips ANSI escapes and limits length", () => {
    const ansiy = `\u001b[31mFAKE_RED\u001b[0m`;
    const msg = sanitizeError(new Error(ansiy), "test_tag");
    expect(msg).toContain("test_tag:");
    expect(msg).not.toContain("\u001b[");
    expect(msg).toContain("FAKE_RED");
  });

  it("sanitizeError redacts messages that mention secret-like words (excluding abort/timeout heuristics)", () => {
    const msg = sanitizeError(new Error("password leaked"), "tag");
    expect(msg).toContain("[redacted sensitive error]");
  });

  it("sanitizeError keeps abort/timeout messages readable (they are diagnostic)", () => {
    const msg = sanitizeError(new Error("AbortError: connect_timeout"), "tag");
    expect(msg).toContain("AbortError");
    expect(msg).toContain("connect_timeout");
  });
});

// ---------- Phase 3 — WsObserver with injected MockSocket -------------------

type SocketEvent = "open" | "message" | "close" | "error";

class MockSocket implements ObservableSocket {
  private handlers: Map<SocketEvent, Array<(...args: unknown[]) => void>> = new Map();
  public sent: string[] = [];
  public closed = false;

  on(event: SocketEvent, listener: (...args: unknown[]) => void): unknown {
    if (!this.handlers.has(event)) this.handlers.set(event, []);
    this.handlers.get(event)!.push(listener);
    return this;
  }
  send(data: string): void {
    this.sent.push(data);
  }
  close(): void {
    this.closed = true;
    this.fire("close", 1000, "ok");
  }
  fire(event: SocketEvent, ...args: unknown[]): void {
    for (const h of this.handlers.get(event) ?? []) h(...args);
  }
}

describe("himo-tui — Phase 3 WsObserver (passive mode)", () => {
  it("starts in idle/connecting and reaches 'open' after socket fires open", () => {
    const sock = new MockSocket();
    const obs = new WsObserver({
      url: "ws://mock.test/",
      sessionId: null,
      pullIntervalMs: 1000,
      connectTimeoutMs: 1000,
      socketFactory: () => sock,
      clock: () => 1_000_000,
    });
    expect(obs.getState().status).toBe("idle");
    obs.start();
    expect(["connecting", "open"]).toContain(obs.getState().status);
    sock.fire("open");
    const s = obs.getState();
    expect(s.status).toBe("open");
    expect(s.mode).toBe("passive");
    expect(s.reconnectCount).toBe(1);
    obs.stop();
  });

  it("PASSIVE MODE — never calls socket.send (zero side-effect)", () => {
    const sock = new MockSocket();
    const obs = new WsObserver({
      url: "ws://mock.test/",
      sessionId: null,
      pullIntervalMs: 100,
      connectTimeoutMs: 1000,
      socketFactory: () => sock,
      clock: () => 1_000_000,
    });
    obs.start();
    sock.fire("open");
    sock.fire("message", JSON.stringify({ type: "heartbeat", sessionId: "x" }));
    expect(sock.sent.length).toBe(0);
    expect(obs.getState().debugSnapshotsSent).toBe(0);
    obs.stop();
  });

  it("ingests a debug_snapshot message and updates summary fields defensively", () => {
    const sock = new MockSocket();
    let now = 1_000_000;
    const obs = new WsObserver({
      url: "ws://mock.test/",
      sessionId: null,
      pullIntervalMs: 1000,
      connectTimeoutMs: 1000,
      socketFactory: () => sock,
      clock: () => now,
    });
    obs.start();
    sock.fire("open");
    now += 10;
    sock.fire(
      "message",
      JSON.stringify({
        type: "debug_snapshot",
        sessionId: "session-abc-9999",
        seq: 7,
        timestamp: now,
        payload: {
          session: {
            duplex_state: "listening",
            user_turn_state: "speech_active",
            playback: "idle",
            safety: "safe",
            avatar_mode: "calm",
          },
        },
      }),
    );
    const s = obs.getState();
    expect(s.messagesReceived).toBe(1);
    expect(s.debugSnapshotsReceived).toBe(1);
    expect(s.summary).not.toBeNull();
    expect(s.summary!.lastSeq).toBe(7);
    expect(s.summary!.lastSessionIdRedacted).toBe("…9999");
    expect(s.summary!.duplexState).toBe("listening");
    expect(s.summary!.userTurnState).toBe("speech_active");
    expect(s.summary!.playbackState).toBe("idle");
    expect(s.summary!.safetyState).toBe("safe");
    expect(s.summary!.avatarMode).toBe("calm");
    obs.stop();
  });

  it("drops non-string-enum fields (defensive against raw user text leakage)", () => {
    const sock = new MockSocket();
    const obs = new WsObserver({
      url: "ws://mock.test/",
      sessionId: null,
      pullIntervalMs: 1000,
      connectTimeoutMs: 1000,
      socketFactory: () => sock,
      clock: () => 1_000_000,
    });
    obs.start();
    sock.fire("open");
    sock.fire(
      "message",
      JSON.stringify({
        type: "debug_snapshot",
        sessionId: "session-1",
        seq: 1,
        timestamp: 1,
        payload: {
          session: {
            duplex_state: "this should leak <evil> raw user text",
            user_turn_state: { wrongShape: true },
          },
        },
      }),
    );
    const s = obs.getState().summary!;
    expect(s.duplexState).toBeNull(); // failed SAFE_ENUM_PATTERN
    expect(s.userTurnState).toBeNull(); // not a string
    obs.stop();
  });

  it("records an error and transitions to 'error' status when socket emits error", () => {
    const sock = new MockSocket();
    const obs = new WsObserver({
      url: "ws://mock.test/",
      sessionId: null,
      pullIntervalMs: 1000,
      connectTimeoutMs: 1000,
      socketFactory: () => sock,
      clock: () => 1_000_000,
    });
    obs.start();
    sock.fire("error", new Error("ECONNREFUSED"));
    const s = obs.getState();
    expect(s.status).toBe("error");
    expect(s.errorCount).toBe(1);
    expect(s.lastError).toContain("ECONNREFUSED");
    obs.stop();
  });

  it("ignores optional diagnostics while preserving known-safe session extraction", () => {
    const sock = new MockSocket();
    const obs = new WsObserver({
      url: "ws://mock.test/",
      sessionId: null,
      pullIntervalMs: 1000,
      connectTimeoutMs: 1000,
      socketFactory: () => sock,
      clock: () => 1_000_000,
    });
    obs.start();
    sock.fire("open");
    sock.fire(
      "message",
      JSON.stringify({
        type: "debug_snapshot",
        sessionId: "session-diagnostics-123456",
        seq: 12,
        timestamp: 1_000_010,
        payload: {
          session: {
            duplexState: { state: "listening" },
            userTurnState: { state: "silent" },
          },
          diagnostics: {
            runtime_metrics: { observer_only: true },
          },
        },
      }),
    );
    const s = obs.getState().summary!;
    expect(s.lastSeq).toBe(12);
    expect(s.lastSessionIdRedacted).toBe("…3456");
    expect(s.duplexState).toBe("listening");
    expect(s.userTurnState).toBe("silent");
    obs.stop();
  });
});

describe("himo-tui — Phase 3 WsObserver (pull mode)", () => {
  it("PULL MODE — sends exactly one outgoing message; type is 'debug_snapshot' and includes sessionId/seq/timestamp", () => {
    const sock = new MockSocket();
    let now = 5_000_000;
    const obs = new WsObserver({
      url: "ws://mock.test/",
      sessionId: "sess-LIVE-2024",
      // pullIntervalMs > test scope -> initial send only, no setInterval fire
      pullIntervalMs: 60_000,
      connectTimeoutMs: 1000,
      socketFactory: () => sock,
      clock: () => now,
    });
    obs.start();
    sock.fire("open");
    expect(sock.sent.length).toBe(1);
    const parsed = JSON.parse(sock.sent[0]);
    expect(parsed.type).toBe("debug_snapshot");
    expect(parsed.sessionId).toBe("sess-LIVE-2024");
    expect(typeof parsed.seq).toBe("number");
    expect(parsed.timestamp).toBe(5_000_000);
    expect(parsed.payload).toEqual({});
    expect(obs.getState().debugSnapshotsSent).toBe(1);
    obs.stop();
  });

  it("PULL MODE — correlates response by seq to compute RTT", () => {
    const sock = new MockSocket();
    let now = 9_000_000;
    const obs = new WsObserver({
      url: "ws://mock.test/",
      sessionId: "sess-rtt",
      pullIntervalMs: 60_000,
      connectTimeoutMs: 1000,
      socketFactory: () => sock,
      clock: () => now,
    });
    obs.start();
    sock.fire("open");
    const sentMsg = JSON.parse(sock.sent[0]);
    now += 23; // server takes 23ms
    sock.fire(
      "message",
      JSON.stringify({
        type: "debug_snapshot",
        sessionId: "sess-rtt",
        seq: sentMsg.seq,
        timestamp: now,
        payload: { session: {} },
      }),
    );
    expect(obs.getState().summary!.lastRttMs).toBe(23);
    obs.stop();
  });
});

describe("himo-tui — Phase 3 render WS panel", () => {
  it("renders 'mode=passive status=open' when ws is open in passive mode", () => {
    const ws: WsObserverStateSnapshot = {
      url: "ws://mock.test/",
      mode: "passive",
      status: "open",
      lastMessageAtMs: 1_700_000_000_000,
      reconnectCount: 1,
      timeoutCount: 0,
      errorCount: 0,
      messagesReceived: 3,
      debugSnapshotsReceived: 0,
      debugSnapshotsSent: 0,
      lastError: null,
      summary: null,
    };
    const snapshot: Snapshot = { ...buildMockSnapshot({ target: "t", label: "l" }), ws };
    const out = renderSnapshot(snapshot);
    expect(out).toContain("WS · DEBUG_SNAPSHOT");
    expect(out).toContain("mode=passive");
    expect(out).toContain("status=open");
    expect(out).toContain("snapshots_sent=0");
    expect(out).toContain("passive listen");
    expect(out).toContain("zero side-effect");
  });

  it("renders error state without stack and with sanitized message", () => {
    const ws: WsObserverStateSnapshot = {
      ...createDisabledWsState(),
      url: "ws://broken.test/",
      mode: "passive",
      status: "error",
      errorCount: 1,
      reconnectCount: 1,
      lastError: "socket_error: ECONNREFUSED",
    };
    const snapshot: Snapshot = { ...buildMockSnapshot({ target: "t", label: "l" }), ws };
    const out = renderSnapshot(snapshot);
    expect(out).toContain("status=");
    expect(out).toContain("ECONNREFUSED");
    expect(out).not.toContain("at WsObserver"); // no stack
  });

  it("renders a summary line with redacted sessionId after pull-mode snapshot received", () => {
    const ws: WsObserverStateSnapshot = {
      url: "ws://mock.test/",
      mode: "pull",
      status: "open",
      lastMessageAtMs: 1_700_000_000_000,
      reconnectCount: 1,
      timeoutCount: 0,
      errorCount: 0,
      messagesReceived: 2,
      debugSnapshotsReceived: 1,
      debugSnapshotsSent: 1,
      lastError: null,
      summary: {
        lastSeq: 42,
        lastSessionIdRedacted: "…abcd",
        lastRttMs: 9,
        duplexState: "listening",
        userTurnState: "speech_active",
        playbackState: "idle",
        safetyState: "safe",
        avatarMode: "calm",
      },
    };
    const snapshot: Snapshot = { ...buildMockSnapshot({ target: "t", label: "l" }), ws };
    const out = renderSnapshot(snapshot);
    expect(out).toContain("mode=pull");
    expect(out).toContain("last_seq=42");
    expect(out).toContain("last_session=…abcd");
    expect(out).toContain("rtt=9ms");
    expect(out).toContain("duplex=listening");
    expect(out).toContain("userTurn=speech_active");
    expect(out).toContain("playback=idle");
    expect(out).toContain("safety=safe");
    expect(out).toContain("avatar=calm");
    // raw sessionId MUST NOT leak
    expect(out).not.toMatch(/session[-_]?[A-Za-z0-9]{6,}/);
  });
});

// ---------- Phase 4A-v: boxed layout + adaptive 2-column ------------------

describe("himo-tui — Phase 4A-v boxed layout invariants", () => {
  const snapshot = buildMockSnapshot({
    target: "http://127.0.0.1:8891",
    label: "himo-kl-joi",
  });

  it("renders square-corner top edges (┌...┐) for flight deck boxes", () => {
    const out = renderSnapshot(snapshot);
    // eight boxes: four metric cards + four flight deck panels.
    // FOOTER is intentionally NOT boxed.
    const topCorners = (out.match(/┌/g) ?? []).length;
    const bottomCorners = (out.match(/└/g) ?? []).length;
    expect(topCorners).toBeGreaterThanOrEqual(6);
    expect(bottomCorners).toBe(topCorners);
  });

  it("each box title is wrapped in [ ... ] uppercase markers", () => {
    const out = renderSnapshot(snapshot);
    expect(out).toContain("[ RUNTIME ]");
    expect(out).toContain("[ OPC GPU ]");
    expect(out).toContain("[ MODEL STATE ]");
    expect(out).toContain("[ TOKEN THROUGHPUT ]");
    expect(out).toContain("[ 01  OVERVIEW  SYSTEM VITALS ]");
    expect(out).toContain("[ 02  RUNTIME  LIVE EVENTS ]");
    expect(out).toContain("[ 03  OPC / MODEL  DEPLOYMENT ]");
    expect(out).toContain("[ 04  SAFETY  SYSTEM CLEAR ]");
  });

  it("forceWidth>=130 produces a flight deck grid (OVERVIEW adjacent to RUNTIME on the same row)", () => {
    const out = renderSnapshot(snapshot, { forceWidth: 140 });
    const linesOut = out.split("\n");
    const idxTopbarRow = linesOut.findIndex((l) => l.includes("[ 01  OVERVIEW  SYSTEM VITALS ]"));
    const idxHealthRow = linesOut.findIndex((l) =>
      l.includes("[ 02  RUNTIME  LIVE EVENTS ]"),
    );
    expect(idxTopbarRow).toBeGreaterThan(0);
    expect(idxHealthRow).toBe(idxTopbarRow); // same line in 2-col mode
    const idxLatestRow = linesOut.findIndex((l) =>
      l.includes("[ 03  OPC / MODEL  DEPLOYMENT ]"),
    );
    const idxHistoryRow = linesOut.findIndex((l) =>
      l.includes("[ 04  SAFETY  SYSTEM CLEAR ]"),
    );
    expect(idxLatestRow).toBeGreaterThan(idxTopbarRow);
    expect(idxHistoryRow).toBe(idxLatestRow);
  });

  it("forceWidth<130 keeps the flight deck panels in a single-column stack", () => {
    const out = renderSnapshot(snapshot, { forceWidth: 80 });
    const linesOut = out.split("\n");
    const idxTopbarRow = linesOut.findIndex((l) => l.includes("[ 01  OVERVIEW  SYSTEM VITALS ]"));
    const idxHealthRow = linesOut.findIndex((l) =>
      l.includes("[ 02  RUNTIME  LIVE EVENTS ]"),
    );
    expect(idxTopbarRow).toBeGreaterThan(0);
    expect(idxHealthRow).toBeGreaterThan(idxTopbarRow); // not same line
  });

  it("preserves the flight deck substring order in 2-col mode", () => {
    const out = renderSnapshot(snapshot, { forceWidth: 140 });
    const panels = [
      "JOI / OPC FLIGHT DECK",
      "RUNTIME",
      "OPC GPU",
      "MODEL STATE",
      "TOKEN THROUGHPUT",
      "01  OVERVIEW",
      "02  RUNTIME",
      "03  OPC / MODEL",
      "04  SAFETY",
      "FOOTER",
    ];
    let cursor = 0;
    for (const p of panels) {
      const idx = out.indexOf(p, cursor);
      expect(idx, `panel ${p} after cursor ${cursor}`).toBeGreaterThanOrEqual(
        0,
      );
      cursor = idx;
    }
  });

  it("footer keeps the substring 'q quit', 'r refresh', 'h help', 'p pause' contiguous (color tokens applied at segment scope)", () => {
    const out = renderSnapshot(snapshot);
    // contiguous → not split by ANSI escape bytes — important for the
    // Phase 4A-ii footer hotkey assertions in test mode.
    expect(out).toContain("q quit");
    expect(out).toContain("r refresh");
    expect(out).toContain("h help");
    expect(out).toContain("p pause");
  });

  it("two-column joined rows have a 2-space inter-panel gap (no zero-width seam)", () => {
    const out = renderSnapshot(snapshot, { forceWidth: 140 });
    // The topbar / health joined row must contain "┐  ┌" (right-edge of
    // left box, gap, left-edge of right box) somewhere on the top row.
    expect(out).toMatch(/┐  ┌/);
  });
});
