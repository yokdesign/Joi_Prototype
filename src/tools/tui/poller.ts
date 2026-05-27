/**
 * himo-tui Phase 2 — read-only HTTP polling loop.
 *
 * Drives repeated frames against an injectable `SnapshotFetcher`, composes
 * a `Snapshot` per frame, renders it, paints to the screen, and accumulates
 * latency / error stats. Every external collaborator (fetcher, clock,
 * sleeper, writer, onFrame) is injectable so unit tests can run the loop
 * deterministically without network, timers, or stdout.
 *
 * Cadence:
 *   - `/health` and `/api/dev/roadshow/latest` are fetched EVERY frame
 *     (interval = `args.intervalMs`, default 2000 ms).
 *   - `/api/dev/roadshow/history` is fetched on a SEPARATE cadence
 *     (`args.historyIntervalMs`, default 5000 ms). Between fetches the
 *     last successful history result is reused; cache hits report 0 ms
 *     latency and are NOT counted into the history stats samples.
 *
 * Exit:
 *   - When `--once` (or `effectiveMaxFrames === 1`): exits after 1 frame.
 *   - When `--max-frames N`: exits after N frames (test mode).
 *   - Otherwise: runs until the host process is killed (Ctrl+C).
 *
 * Read-only guarantees:
 *   - The loop calls ONLY the 3 GET methods on `SnapshotFetcher`.
 *   - It NEVER mutates anything on the runtime side: no POST / PUT / DELETE
 *     / PATCH paths exist anywhere in this module; no WebSocket message is
 *     sent; no Roadshow signal is injected; no shell command is invoked.
 */

import { renderSnapshot } from "./render.js";
import { paintFrame } from "./screen.js";
import { StatsTracker } from "./stats.js";
import {
  HISTORY_CAP_DEFAULT,
  type CliArgs,
  type FetchOutcome,
  type HealthResponse,
  type HistoryResponse,
  type LatestResponse,
  type Snapshot,
  type SnapshotFetcher,
  type WsObserverStateSnapshot,
} from "./types.js";

export interface PollLoopOptions {
  args: CliArgs;
  fetcher: SnapshotFetcher;
  /** `null` = run forever (Ctrl+C only); otherwise stop after N frames.
   * `args.once` and `args.maxFrames` are resolved into this single value
   * by `index.ts:main`. */
  maxFrames: number | null;
  /** Defaults to `Date.now`. */
  clock?: () => number;
  /** Defaults to a real `setTimeout`-backed sleeper. */
  sleeper?: (ms: number) => Promise<void>;
  /** Defaults to `(s) => process.stdout.write(s)`. */
  writer?: (text: string) => void;
  /** Optional hook called after each frame is composed (BEFORE paint).
   * Used by unit tests to capture rendered snapshots without parsing
   * stdout. */
  onFrame?: (snapshot: Snapshot, frameIndex: number) => void;
  /** Phase 3: optional read-only WebSocket observer. The poller only ever
   * READS `wsStateProvider()` once per frame and threads the immutable
   * snapshot into `Snapshot.ws`; it never starts, stops, or sends through
   * the observer (lifecycle stays in `index.ts:main`). */
  wsStateProvider?: () => WsObserverStateSnapshot | null;
}

const FETCH_NOT_YET_ATTEMPTED: FetchOutcome<HistoryResponse> = {
  ok: false,
  data: null,
  status: null,
  latencyMs: 0,
  error: "no history fetched yet",
};

export async function runPollLoop(options: PollLoopOptions): Promise<void> {
  const {
    args,
    fetcher,
    maxFrames,
    clock = () => Date.now(),
    sleeper = defaultSleeper,
    writer = defaultWriter,
    onFrame,
  } = options;

  const stats = new StatsTracker();
  let cachedHistory: FetchOutcome<HistoryResponse> = FETCH_NOT_YET_ATTEMPTED;
  let lastHistoryFetchAt = -Infinity;
  let frame = 0;

  while (true) {
    const t0 = clock();

    const [health, latest] = await Promise.all([
      fetcher.getHealth(),
      fetcher.getLatest(),
    ]);

    const shouldFetchHistory =
      lastHistoryFetchAt < 0 || t0 - lastHistoryFetchAt >= args.historyIntervalMs;

    let history: FetchOutcome<HistoryResponse>;
    if (shouldFetchHistory) {
      history = await fetcher.getHistory();
      cachedHistory = history;
      lastHistoryFetchAt = t0;
    } else {
      history = { ...cachedHistory, latencyMs: 0 };
    }

    const latencyLastMs = clock() - t0;

    stats.recordFrame({
      health,
      latest,
      history,
      historyFetched: shouldFetchHistory,
      nowMs: clock(),
    });

    const snapshot: Snapshot = {
      target: args.target,
      label: args.label,
      capturedAtMs: clock(),
      source: args.mock ? "mock" : "http",
      health,
      latest,
      history,
      historyCap: HISTORY_CAP_DEFAULT,
      latencyLastMs,
      stats: stats.snapshot(),
      ws: options.wsStateProvider != null ? options.wsStateProvider() : null,
    };

    if (onFrame != null) onFrame(snapshot, frame);

    const rendered = renderSnapshot(snapshot);
    paintFrame(rendered, {
      noClear: args.noClear,
      isFirstFrame: frame === 0,
      writer,
    });

    frame += 1;

    if (maxFrames != null && frame >= maxFrames) return;

    await sleeper(args.intervalMs);
  }
}

function defaultSleeper(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function defaultWriter(text: string): void {
  process.stdout.write(text);
}
