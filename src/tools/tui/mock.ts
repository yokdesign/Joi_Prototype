/**
 * himo-tui Phase 1 — static fixtures for `--mock` mode.
 *
 * When `--mock` is selected, NO network access happens. The fixture shape
 * mirrors the canonical runtime endpoint responses observed on HIMO-KL-JOI
 * port 8891 as of 2026-05-27, BUT this file imports no runtime contract —
 * it is the TUI's own narrow view of the data (per DEC-075 §3.2 boundary
 * discipline).
 */

import {
  HISTORY_CAP_DEFAULT,
  type FetchOutcome,
  type HealthResponse,
  type HistoryResponse,
  type LatestResponse,
  type Snapshot,
  type SnapshotFetcher,
} from "./types.js";

const MOCK_BASE_TS = 1779800813654;

const mockHealth: HealthResponse = {
  ok: true,
  service: "joi-phase1-prototype",
};

const mockLatestSignal = {
  source: "apple_bridge",
  timestampMs: MOCK_BASE_TS,
  proximity: "absent",
  gaze: "unknown",
  posture: "unknown",
  speechPace: "unknown",
  voiceEnergy: "unknown",
  silence: "long",
  interactionState: "calm",
  confidence: 0.6,
} as const;

const mockLatest: LatestResponse = {
  ok: true,
  signal: { ...mockLatestSignal },
};

const mockHistory: HistoryResponse = {
  ok: true,
  signals: [
    { ...mockLatestSignal },
    {
      source: "apple_bridge",
      timestampMs: MOCK_BASE_TS - 6897,
      proximity: "normal",
      gaze: "away",
      posture: "leaning_back",
      speechPace: "slow",
      voiceEnergy: "low",
      silence: "short",
      interactionState: "fragile",
      confidence: 0.7,
    },
    {
      source: "apple_bridge",
      timestampMs: MOCK_BASE_TS - 13984,
      proximity: "normal",
      gaze: "toward_screen",
      posture: "neutral",
      speechPace: "fast",
      voiceEnergy: "high",
      silence: "none",
      interactionState: "anxious",
      confidence: 0.9,
    },
    {
      source: "apple_bridge",
      timestampMs: MOCK_BASE_TS - 24629,
      proximity: "near",
      gaze: "toward_screen",
      posture: "leaning_in",
      speechPace: "normal",
      voiceEnergy: "normal",
      silence: "none",
      interactionState: "seeking_closeness",
      confidence: 1,
    },
    {
      source: "apple_bridge",
      timestampMs: MOCK_BASE_TS - 24629,
      proximity: "normal",
      gaze: "toward_screen",
      posture: "neutral",
      speechPace: "normal",
      voiceEnergy: "low",
      silence: "long",
      interactionState: "calm",
      confidence: 0.85,
    },
  ],
};

function okOutcome<T>(data: T): FetchOutcome<T> {
  return { ok: true, data, status: 200, latencyMs: 0, error: null };
}

export function buildMockSnapshot(args: {
  target: string;
  label: string;
}): Snapshot {
  return {
    target: args.target,
    label: args.label,
    capturedAtMs: MOCK_BASE_TS,
    source: "mock",
    health: okOutcome({ ...mockHealth }),
    latest: okOutcome({ ok: true, signal: { ...mockLatestSignal } }),
    history: okOutcome({
      ok: true,
      signals: (mockHistory.signals ?? []).map((s) => ({ ...s })),
    }),
    historyCap: HISTORY_CAP_DEFAULT,
    latencyLastMs: 0,
    stats: null,
    ws: null,
  };
}

/** Phase 2 — in-memory `SnapshotFetcher` for `--mock` mode and unit tests.
 *
 * Returns fresh deep-cloned fixture objects on each call so polling-mode
 * mutations to the rendered signal cannot leak across frames. No network
 * access happens. Latency is reported as 0ms since no real I/O occurs. */
export function createMockFetcher(): SnapshotFetcher {
  return {
    getHealth: async () => okOutcome({ ...mockHealth }),
    getLatest: async () =>
      okOutcome({ ok: true, signal: { ...mockLatestSignal } }),
    getHistory: async () =>
      okOutcome({
        ok: true,
        signals: (mockHistory.signals ?? []).map((s) => ({ ...s })),
      }),
  };
}
