/**
 * himo-tui Phase 2 — endpoint latency stats + polling-loop counters.
 *
 * Pure in-memory aggregation; no I/O, no timers, no network. Stats are
 * accumulated across the lifetime of a single `pollLoop` run; they do not
 * persist to disk and they are not exposed via any HTTP / WS surface
 * (the TUI is strictly read-only — there is no "publish stats" code path).
 */

import { isTimeoutError } from "./http.js";
import type {
  EndpointStatsSnapshot,
  FetchOutcome,
  PollStatsSnapshot,
} from "./types.js";

class EndpointStats {
  /** Phase 4A-iii: rolling window cap for `recentMs`. Picked to match
   * the default sparkline width (24); independent change of either
   * needs to consider the other. */
  static readonly WINDOW_SIZE = 24;

  private _last: number | null = null;
  private _min: number | null = null;
  private _max: number | null = null;
  private _sum = 0;
  private _samples = 0;
  private _window: number[] = [];

  record(latencyMs: number): void {
    if (!Number.isFinite(latencyMs) || latencyMs < 0) return;
    this._last = latencyMs;
    this._min = this._min == null ? latencyMs : Math.min(this._min, latencyMs);
    this._max = this._max == null ? latencyMs : Math.max(this._max, latencyMs);
    this._sum += latencyMs;
    this._samples += 1;
    this._window.push(latencyMs);
    if (this._window.length > EndpointStats.WINDOW_SIZE) {
      this._window.shift();
    }
  }

  snapshot(): EndpointStatsSnapshot {
    const avg =
      this._samples > 0
        ? Math.round((this._sum / this._samples) * 10) / 10
        : null;
    return {
      last: this._last,
      min: this._min,
      max: this._max,
      avg,
      samples: this._samples,
      recentMs: [...this._window],
    };
  }
}

export class StatsTracker {
  private health = new EndpointStats();
  private latest = new EndpointStats();
  private history = new EndpointStats();
  private errorCount = 0;
  private timeoutCount = 0;
  private lastSuccessAtMs: number | null = null;
  private frames = 0;

  /** Record one fully-rendered frame's outcomes. `historyFetched` is `false`
   * when the frame reused a cached history (no new GET happened). */
  recordFrame(args: {
    health: FetchOutcome<unknown>;
    latest: FetchOutcome<unknown>;
    history: FetchOutcome<unknown>;
    historyFetched: boolean;
    nowMs: number;
  }): void {
    this.frames += 1;

    this.health.record(args.health.latencyMs);
    this.recordOutcomeError(args.health);

    this.latest.record(args.latest.latencyMs);
    this.recordOutcomeError(args.latest);

    if (args.historyFetched) {
      this.history.record(args.history.latencyMs);
      this.recordOutcomeError(args.history);
    }

    const allOk =
      args.health.ok &&
      args.latest.ok &&
      // history may be a cache hit; if so, only require that the cached value was ok
      args.history.ok;
    if (allOk) {
      this.lastSuccessAtMs = args.nowMs;
    }
  }

  snapshot(): PollStatsSnapshot {
    return {
      health: this.health.snapshot(),
      latest: this.latest.snapshot(),
      history: this.history.snapshot(),
      errorCount: this.errorCount,
      timeoutCount: this.timeoutCount,
      lastSuccessAtMs: this.lastSuccessAtMs,
      frames: this.frames,
    };
  }

  private recordOutcomeError(outcome: FetchOutcome<unknown>): void {
    if (outcome.ok) return;
    this.errorCount += 1;
    if (isTimeoutError(outcome.error)) {
      this.timeoutCount += 1;
    }
  }
}
