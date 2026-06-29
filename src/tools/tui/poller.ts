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
  type GlobalObservationFrame,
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
  /** Optional global flight deck provider. It is read-only and owned by
   * `index.ts`; the poller only awaits a normalized observation frame and
   * threads it into `Snapshot.global`. */
  globalFrameProvider?: (
    snapshot: Snapshot,
  ) => Promise<GlobalObservationFrame | null> | GlobalObservationFrame | null;
  /** Phase 4A-ii: optional shared UI-state object updated by `index.ts`
   * from input keystrokes (`q`/`r`/`h`/`p`). The poller READS this every
   * iteration; it never writes to it. `shouldQuit` breaks the loop after
   * the current paint completes; `paused` skips the fetch and
   * `stats.recordFrame` on the next iteration; `showHelp` is threaded
   * verbatim into `Snapshot.showHelp` for the renderer to overlay. */
  uiState?: UiState;
  /** Phase 4A-ii: optional inter-frame wakeup signal. When provided,
   * the poller awaits `Promise.race([sleeper(ms), waitForWake()])` after
   * each frame so that a `q`/`r`/`h`/`p` keystroke OR a `resize` event
   * cuts the sleep short and the next iteration runs immediately. When
   * omitted, the poller falls back to a plain `await sleeper(ms)`
   * (Phase 1/2/3 behaviour) so existing tests keep their semantics. */
  waitForWake?: () => Promise<void>;
}

/** Phase 4A-ii — shared mutable UI state surface that `index.ts:main`
 * updates from input events and the poller reads each iteration.
 *
 * `index.ts` is the SOLE writer; the poller is read-only against this
 * object. Tests that drive the poller directly may mutate it from
 * `onFrame` callbacks (synchronous between frames) to simulate
 * keystrokes deterministically. */
export interface UiState {
  paused: boolean;
  showHelp: boolean;
  shouldQuit: boolean;
}

/** Phase 4A-ii — minimal "kick a waiter" primitive used to make
 * `await sleeper(ms)` interruptable.
 *
 * Semantics:
 *   - `wake()` while a waiter is suspended ⇒ resolves it and sets a
 *     latched `pending` flag that the NEXT `waitForWake()` will
 *     immediately consume (no spurious extra sleep).
 *   - `wake()` while no waiter is suspended ⇒ latches `pending = true`.
 *   - `waitForWake()` while `pending` ⇒ returns `Promise.resolve()` and
 *     clears the latch.
 *   - `waitForWake()` otherwise ⇒ returns a fresh promise that resolves
 *     on the next `wake()`.
 *
 * Multiple wakes coalesce; the latch is a one-bit edge. */
export interface WakeupSignal {
  wake(): void;
  waitForWake(): Promise<void>;
}

export function createWakeupSignal(): WakeupSignal {
  let pending = false;
  let resolveCurrent: (() => void) | null = null;
  let currentPromise: Promise<void> | null = null;

  return {
    wake() {
      pending = true;
      if (resolveCurrent != null) {
        const r = resolveCurrent;
        resolveCurrent = null;
        currentPromise = null;
        r();
      }
    },
    waitForWake() {
      if (pending) {
        pending = false;
        return Promise.resolve();
      }
      if (currentPromise == null) {
        currentPromise = new Promise<void>((resolve) => {
          resolveCurrent = resolve;
        });
      }
      return currentPromise;
    },
  };
}

const FETCH_NOT_YET_ATTEMPTED: FetchOutcome<HistoryResponse> = {
  ok: false,
  data: null,
  status: null,
  latencyMs: 0,
  error: "no history fetched yet",
};

/** Phase 4A-ii — cadence while paused. A short tick (250 ms) keeps the
 * UI responsive to keystrokes / resize during pause without spinning the
 * CPU. No fetcher call happens while paused, so cadence is purely about
 * keystroke latency. */
const PAUSED_TICK_MS = 250;

export async function runPollLoop(options: PollLoopOptions): Promise<void> {
  const {
    args,
    fetcher,
    maxFrames,
    clock = () => Date.now(),
    sleeper = defaultSleeper,
    writer = defaultWriter,
    onFrame,
    uiState,
    waitForWake,
  } = options;

  const stats = new StatsTracker();
  let cachedHistory: FetchOutcome<HistoryResponse> = FETCH_NOT_YET_ATTEMPTED;
  let lastHistoryFetchAt = -Infinity;
  let frame = 0;
  let lastSnapshot: Snapshot | null = null;
  /** Phase 4A-v hotfix: digest of the most recently *painted* rendered
   * frame. Used by the paint-dedup short-circuit below to suppress the
   * `\x1b[2J\x1b[H` clear-screen + repaint when the new render is
   * byte-identical to the prior painted frame. This is the
   * "press p → screen flickers every 250 ms" fix: paused iterations
   * now reuse the prior snapshot verbatim (including capturedAtMs and
   * ws), so the renderer's output is byte-stable across paused frames
   * and the redundant clear is never emitted. */
  let lastPaintedRendered: string | null = null;

  while (true) {
    const paused = uiState?.paused === true && lastSnapshot != null;
    const showHelp = uiState?.showHelp === true;

    let snapshot: Snapshot;
    if (paused) {
      // Paused: reuse the prior frame VERBATIM except for the two
      // user-toggleable flags (`paused` / `showHelp`). `capturedAtMs`
      // and `ws` are intentionally NOT refreshed — freezing them is
      // what makes the rendered output byte-stable across paused
      // iterations, which the `lastPaintedRendered` dedup below relies
      // on to skip the clear-screen flicker. The "[PAUSED]" indicator
      // in the TopBar already communicates that the view is frozen,
      // so a static `t=…` timestamp is the more honest UX (matches
      // what `htop`/`btop` do when their "freeze" key is held).
      snapshot = {
        ...lastSnapshot!,
        paused: true,
        showHelp,
      };
    } else {
      const t0 = clock();

      const [health, latest] = await Promise.all([
        fetcher.getHealth(),
        fetcher.getLatest(),
      ]);

      const shouldFetchHistory =
        lastHistoryFetchAt < 0 ||
        t0 - lastHistoryFetchAt >= args.historyIntervalMs;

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

      snapshot = {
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
        ws:
          options.wsStateProvider != null
            ? options.wsStateProvider()
            : null,
        global: null,
        paused: false,
        showHelp,
      };
      if (options.globalFrameProvider != null) {
        try {
          snapshot = {
            ...snapshot,
            global: await options.globalFrameProvider(snapshot),
          };
        } catch {
          snapshot = { ...snapshot, global: null };
        }
      }
    }

    lastSnapshot = snapshot;

    if (onFrame != null) onFrame(snapshot, frame);

    const rendered = renderSnapshot(snapshot);
    // Phase 4A-v hotfix: digest-based paint dedup. When the new render
    // is byte-identical to the most recently painted frame, suppress
    // the entire `paintFrame(...)` call (which would otherwise write
    // `\x1b[2J\x1b[H` followed by the same content). This is what
    // eliminates the "every 250 ms full-screen flicker" symptom while
    // paused. `onFrame` still fires above so unit tests that inspect
    // each composed frame see the full sequence regardless of paint.
    if (rendered !== lastPaintedRendered) {
      paintFrame(rendered, {
        noClear: args.noClear,
        isFirstFrame: lastPaintedRendered === null,
        writer,
      });
      lastPaintedRendered = rendered;
    }

    frame += 1;

    if (maxFrames != null && frame >= maxFrames) return;
    if (uiState != null && uiState.shouldQuit) return;

    const sleepMs = uiState?.paused === true ? PAUSED_TICK_MS : args.intervalMs;
    if (waitForWake != null) {
      await Promise.race([sleeper(sleepMs), waitForWake()]);
    } else {
      await sleeper(sleepMs);
    }
    // Re-check after the await — keystroke listeners may have flipped
    // `shouldQuit` while we slept. Use explicit `!= null && .foo`
    // rather than `?.foo === true` to avoid TypeScript narrowing the
    // post-await access to a non-matching literal type.
    if (uiState != null && uiState.shouldQuit) return;
  }
}

function defaultSleeper(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function defaultWriter(text: string): void {
  process.stdout.write(text);
}
