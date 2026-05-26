/**
 * himo-tui Phase 1 — narrow read-only shapes for the HIMO Core Runtime
 * observability console.
 *
 * These types describe ONLY the subset of canonical runtime endpoint
 * responses that the TUI reads (no mutation, no POST). They are decoupled
 * from the canonical runtime `RoadshowSignal` schema on purpose — the TUI
 * does NOT import any runtime contract type, in order to keep Phase 1
 * boundary discipline (per DEC-075 §3.2 and the WP-A5-PHASE-1-IMPLEMENT
 * kickoff). Unknown fields are accepted and rendered defensively; sensitive
 * keys are redacted at the render layer (see `render.ts`).
 */

export interface CliArgs {
  target: string;
  label: string;
  once: boolean;
  mock: boolean;
  /** Polling cadence for `/health` + `/api/dev/roadshow/latest` (Phase 2). */
  intervalMs: number;
  /** Independent polling cadence for `/api/dev/roadshow/history` (Phase 2). */
  historyIntervalMs: number;
  /** When true, do not clear the screen between frames; print a separator line instead. */
  noClear: boolean;
  /** Test-only: exit after this many rendered frames. `null` = unlimited. */
  maxFrames: number | null;
  unknownArgs: string[];
}

export interface HealthResponse {
  ok?: boolean;
  service?: string;
  [k: string]: unknown;
}

export interface RoadshowSignal {
  source?: string;
  timestampMs?: number;
  proximity?: string;
  gaze?: string;
  posture?: string;
  speechPace?: string;
  voiceEnergy?: string;
  silence?: string;
  interactionState?: string;
  confidence?: number;
  [k: string]: unknown;
}

export interface LatestResponse {
  ok?: boolean;
  signal?: RoadshowSignal | null;
  [k: string]: unknown;
}

export interface HistoryResponse {
  ok?: boolean;
  signals?: RoadshowSignal[];
  [k: string]: unknown;
}

export interface FetchOutcome<T> {
  ok: boolean;
  data: T | null;
  status: number | null;
  latencyMs: number;
  error: string | null;
}

export interface Snapshot {
  target: string;
  label: string;
  capturedAtMs: number;
  source: "mock" | "http";
  health: FetchOutcome<HealthResponse>;
  latest: FetchOutcome<LatestResponse>;
  history: FetchOutcome<HistoryResponse>;
  historyCap: number;
  latencyLastMs: number;
  /** Phase 2: accumulated polling stats. `null` when the renderer is invoked
   * outside a polling context (legacy callers); `Snapshot`s built by the
   * Phase 2 `pollLoop` always carry a populated `stats`. */
  stats: PollStatsSnapshot | null;
}

/** Phase 2 — read-only fetcher interface. Each method is GET-only; no other
 * verb exists in this contract. Production implementations live in
 * `http.ts:createHttpFetcher`; test / `--mock` implementations live in
 * `mock.ts:createMockFetcher`. */
export interface SnapshotFetcher {
  getHealth(): Promise<FetchOutcome<HealthResponse>>;
  getLatest(): Promise<FetchOutcome<LatestResponse>>;
  getHistory(): Promise<FetchOutcome<HistoryResponse>>;
}

export interface EndpointStatsSnapshot {
  last: number | null;
  min: number | null;
  max: number | null;
  /** Rounded to one decimal place. */
  avg: number | null;
  /** Total number of recorded fetches (success + failure). */
  samples: number;
}

export interface PollStatsSnapshot {
  health: EndpointStatsSnapshot;
  latest: EndpointStatsSnapshot;
  history: EndpointStatsSnapshot;
  /** Count of fetch outcomes where `ok === false` (across all 3 endpoints). */
  errorCount: number;
  /** Subset of `errorCount` whose error string looks like an abort / timeout. */
  timeoutCount: number;
  /** Epoch ms of the most recent frame where all 3 endpoints succeeded. `null`
   * if no such frame has occurred yet in this run. */
  lastSuccessAtMs: number | null;
  /** Number of rendered frames so far (1-based after the first render). */
  frames: number;
}

export const HISTORY_CAP_DEFAULT = 5;

export const READ_ONLY_BANNER =
  "READ-ONLY MODE v1 · no POST · no inject · no mutation";
