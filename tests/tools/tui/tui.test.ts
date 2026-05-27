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

import { parseArgs, resolveMaxFrames } from "../../../src/tools/tui/index.js";
import {
  buildMockSnapshot,
  createMockFetcher,
} from "../../../src/tools/tui/mock.js";
import { runPollLoop } from "../../../src/tools/tui/poller.js";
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
    expect(args.unknownArgs).toEqual([]);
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
      "TOPBAR",
      "RUNTIME HEALTH",
      "ROADSHOW LATEST",
      "ROADSHOW HISTORY",
      "WS · DEBUG_SNAPSHOT",
      "LATENCY",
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
    for (const f of ["mock.ts", "index.ts", "stats.ts", "screen.ts", "render.ts", "ws.ts"]) {
      const src = readFileSync(resolve(SRC_TUI, f), "utf8");
      for (const pat of mutationVerbs) {
        expect(src).not.toMatch(pat);
      }
    }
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
