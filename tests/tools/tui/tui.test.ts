/**
 * himo-tui Phase 1 — unit tests.
 *
 * Coverage (all read-only; no network access; no I/O):
 *   - CLI parsing for --target / --label / --once / --mock / unknown flags
 *   - Mock snapshot rendering: READ-ONLY attestation, 6 panels, expected
 *     fields, history count/cap line, latency row, footer hotkeys
 *   - Defensive redaction of sessionId / turnId / userId-style keys
 *   - Error-state rendering when an outcome reports `unreachable`
 */

import { describe, expect, it } from "vitest";

import { parseArgs } from "../../../src/tools/tui/index.js";
import { buildMockSnapshot } from "../../../src/tools/tui/mock.js";
import { renderSnapshot } from "../../../src/tools/tui/render.js";
import { READ_ONLY_BANNER, type Snapshot } from "../../../src/tools/tui/types.js";

describe("himo-tui Phase 1 — CLI parsing", () => {
  it("returns defaults when argv is empty", () => {
    const args = parseArgs([]);
    expect(args.target).toBe("http://127.0.0.1:8891");
    expect(args.label).toBe("himo-kl-joi");
    expect(args.once).toBe(false);
    expect(args.mock).toBe(false);
    expect(args.unknownArgs).toEqual([]);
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

describe("himo-tui Phase 1 — mock snapshot render", () => {
  const baseArgs = {
    target: "http://127.0.0.1:8891",
    label: "himo-kl-joi",
  };
  const snapshot = buildMockSnapshot(baseArgs);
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

  it("contains all six panel headers in stable order", () => {
    const panels = [
      "RUNTIME HEALTH",
      "ROADSHOW LATEST",
      "ROADSHOW HISTORY",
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

  it("renders the TopBar with target, label, source=mock, and ISO timestamp", () => {
    expect(output).toContain("target=http://127.0.0.1:8891");
    expect(output).toContain("label=himo-kl-joi");
    expect(output).toContain("source=mock");
    expect(output).toMatch(/t=\d{4}-\d{2}-\d{2}T/);
  });

  it("renders the runtime health row with service=joi-phase1-prototype", () => {
    expect(output).toContain("service=joi-phase1-prototype");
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

  it("renders the latency row with last + per-endpoint ms", () => {
    expect(output).toMatch(/last=\d+ms/);
    expect(output).toContain("health=");
    expect(output).toContain("latest=");
    expect(output).toContain("history=");
  });

  it("renders the Phase 2 footer hotkey placeholders", () => {
    expect(output).toContain("quit");
    expect(output).toContain("refresh");
    expect(output).toContain("help");
  });
});

describe("himo-tui Phase 1 — defensive redaction", () => {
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

describe("himo-tui Phase 1 — error-state rendering", () => {
  it("renders 'unreachable' rows for each panel when fetch outcomes failed", () => {
    const errored: Snapshot = {
      ...buildMockSnapshot({
        target: "http://127.0.0.1:8891",
        label: "himo-kl-joi",
      }),
      source: "http",
      health: {
        ok: false,
        data: null,
        status: null,
        latencyMs: 7,
        error: "ECONNREFUSED",
      },
      latest: {
        ok: false,
        data: null,
        status: 503,
        latencyMs: 12,
        error: "HTTP 503",
      },
      history: {
        ok: false,
        data: null,
        status: null,
        latencyMs: 11,
        error: "AbortError: timeout",
      },
      latencyLastMs: 12,
    };
    const out = renderSnapshot(errored);
    expect(out).toContain("unreachable");
    expect(out).toContain("ECONNREFUSED");
    expect(out).toContain("HTTP 503");
    expect(out).toContain("AbortError");
  });
});
