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

export type TuiProfile = "core" | "himo-opc" | "docs-only";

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
  /** Phase 3: WebSocket URL for read-only debug_snapshot observer. `null` =
   * WebSocket disabled; only HTTP polling runs (Phase 2 behaviour). */
  ws: string | null;
  /** Phase 3: max ms to wait for the first WS event under `--once` before
   * rendering and exiting. Default 1000 ms. */
  wsTimeoutMs: number;
  /** Phase 3: optional sessionId to enable pull-mode. When `null`, the
   * observer stays in pure passive-listen mode and sends NOTHING — even the
   * read-only `debug_snapshot` request is suppressed. The owner must opt in
   * explicitly because pull-mode causes the runtime to write a server-side
   * recorder audit log (no state mutation). */
  wsSessionId: string | null;
  /** Phase 3: pull-mode cadence in ms when `wsSessionId` is provided.
   * Default 2000 ms. Ignored when `wsSessionId` is `null`. */
  wsPullIntervalMs: number;
  /** Phase 4A-ii: when `true`, the raw-mode keystroke handler and the
   * `process.stdout.on("resize")` listener are NOT installed even when
   * stdin/stdout are TTYs. Useful for `tee` / pipe capture or paranoid
   * read-only inspection. The interactive runtime is ALSO skipped when
   * `--once` / `--max-frames` / `--no-clear` is set, regardless of this
   * flag (those modes have non-interactive expectations baked into
   * tests / CI). */
  noInteractive: boolean;
  /** Phase 4A-v: when `true`, ALL ANSI color escape sequences are
   * suppressed at the `colorize()` boundary by setting the standard
   * `NO_COLOR` env var on entry to `index.ts:main`. Box-drawing
   * Unicode glyphs are still emitted (they are layout, not color), so
   * the structure remains legible. Honoured in interactive AND
   * non-interactive runs. Equivalent to running with `NO_COLOR=1`
   * exported in the shell. */
  noColor: boolean;
  /** Phase 4A-v: when `true`, force ANSI color output even when stdout is
   * not detected as a TTY. Useful for `ssh host "command"` launches where
   * OpenSSH does not allocate a pseudo-terminal by default. Implemented by
   * setting `FORCE_COLOR=1` and clearing `NO_COLOR` on entry. */
  color: boolean;
  /** Global flight deck profile. `core` preserves the legacy runtime-only view. */
  profile: TuiProfile;
  /** Read-only OPC SSH alias used only by the explicit global profile. */
  opcHost: string;
  /** OpenAI-compatible Gemma endpoint base URL, usually ending in `/v1`. */
  gemmaUrl: string;
  /** Optional health endpoint base URL for the TTS service; null means unconfigured. */
  ttsUrl: string | null;
  /** Optional health endpoint base URL for the ASR service; null means unconfigured. */
  asrUrl: string | null;
  /** Optional public proxy endpoint for Warp / Cloudflare observation. */
  publicUrl: string | null;
  /** Rolling sample window used by global latency rows. */
  latencyWindow: number;
  /** Timeout per read-only global probe. */
  probeTimeoutMs: number;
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
  /** Phase 3: WebSocket observer state. `null` when `--ws` is not provided
   * (HTTP-only Phase 2 behaviour preserved). */
  ws: WsObserverStateSnapshot | null;
  /** Phase 4A-ii: when `true`, polling is suspended (no `fetcher.*` call,
   * no `stats.recordFrame`, the snapshot reuses the prior frame's fields
   * except `capturedAtMs`). Renderer adds a `[PAUSED]` indicator at the
   * top of the TOPBAR panel. Missing / `false` / `undefined` means
   * normal polling. */
  paused?: boolean;
  /** Phase 4A-ii: when `true`, the renderer appends a help overlay
   * after the FOOTER panel listing the four hotkeys and the READ-ONLY
   * reminder. The 7-panel order is unchanged (the overlay is appended,
   * not inserted as an 8th panel). */
  showHelp?: boolean;
  /** Optional global flight deck frame. Absent for `profile=core`. */
  global?: GlobalObservationFrame | null;
}

export type ProbeStatus = "ok" | "degraded" | "down" | "unknown" | "unconfigured";
export type ProbeSeverity = "ok" | "warn" | "err" | "dim";

export interface ProbeResult<T> {
  ok: boolean;
  status: ProbeStatus;
  severity: ProbeSeverity;
  latencyMs: number | null;
  freshnessMs: number | null;
  source: string;
  errorClass: string | null;
  redacted: boolean;
  data: T | null;
}

export interface LatencyMatrixInput {
  id: string;
  label: string;
  status: ProbeStatus;
  tcpConnectMs: number | null;
  httpHealthMs: number | null;
  wsRttMs: number | null;
  sshProbeMs: number | null;
  lastOkAt: number | null;
  errorClass: string | null;
}

export interface LatencyMatrixRow extends LatencyMatrixInput {
  p50: number | null;
  p95: number | null;
  max: number | null;
  samples: number;
}

export interface GlobalObservationFrame {
  profile: TuiProfile;
  capturedAtMs: number;
  target: string;
  label: string;
  projectWp: {
    activeId: string;
    status: string;
    source: string;
  };
  runtime: {
    status: ProbeStatus;
    service: string;
    target: string;
  };
  voicePipeline: {
    asr: ProbeStatus;
    tts: ProbeStatus;
    gemma: ProbeStatus;
    ttfaBand: string;
    currentFocus: string;
  };
  opcGpu: {
    status: ProbeStatus;
    host: string;
    gpuCount: number | null;
    summary: string;
  };
  models: Array<{
    name: string;
    status: ProbeStatus;
    path: string;
    size: string;
    placement: string;
  }>;
  tunnels: Array<{
    name: string;
    status: ProbeStatus;
    endpoint: string;
    note: string;
  }>;
  latencyMatrix: LatencyMatrixRow[];
  evidence: {
    freshness: ProbeStatus;
    latestSource: string;
    sources: string[];
    notes: string[];
  };
  safety: {
    readOnly: boolean;
    noRuntimeSmoke: boolean;
    noRecognizeOrSynthesize: boolean;
    noEnvOrSecrets: boolean;
    wallaWemUntouched: boolean;
    summary: string[];
  };
}

// ---------- Phase 3 — WebSocket read-only observer types ----------------------

/** Phase 3 — allowed outgoing WebSocket message types. This is the CLOSED
 * SET of verbs the observer is ever permitted to send. Anything not listed
 * here MUST NOT be sent (enforced by a source-grep test on `ws.ts`).
 *
 * `debug_snapshot` is read-only at the orchestrator level (it calls
 * `sessions.snapshot()`); the server-side `recorder.recordSnapshot()` is
 * an internal audit log write, not a session-state mutation.
 *
 * Even `debug_snapshot` is opt-in: the observer only sends it when the
 * owner explicitly provides `--ws-session-id`. With `--ws` alone the
 * observer is purely passive — no message is ever sent. */
export const WS_ALLOWED_OUTGOING_TYPES = ["debug_snapshot"] as const;
export type WsAllowedOutgoingType = (typeof WS_ALLOWED_OUTGOING_TYPES)[number];

export type WsStatus =
  | "disabled"
  | "idle"
  | "connecting"
  | "open"
  | "closed"
  | "error";

export type WsMode =
  | "disabled" // no --ws flag
  | "passive" // --ws but no --ws-session-id
  | "pull"; // --ws + --ws-session-id

export interface WsSnapshotSummary {
  /** Last received seq on the wire (untrusted, raw from server). */
  lastSeq: number | null;
  /** Truncated/redacted sessionId — never the raw string. */
  lastSessionIdRedacted: string | null;
  /** Last RTT measurement if the observer can safely correlate request to
   * response (pull-mode only). `null` in passive mode or before first
   * successful pull. */
  lastRttMs: number | null;
  /** Five flat string summaries (avatar / duplex / userTurn / playback /
   * safety). The observer extracts these defensively from the server
   * snapshot when keys are present and known-safe; missing keys yield
   * `null`. No raw JSON is ever included. */
  duplexState: string | null;
  userTurnState: string | null;
  playbackState: string | null;
  safetyState: string | null;
  avatarMode: string | null;
}

export interface WsObserverStateSnapshot {
  url: string;
  mode: WsMode;
  status: WsStatus;
  /** Epoch ms when the observer last received ANY message; `null` if none. */
  lastMessageAtMs: number | null;
  /** Total number of (re)connection attempts since the observer started. */
  reconnectCount: number;
  /** Total number of connect-timeout events (distinct from generic errors). */
  timeoutCount: number;
  /** Total number of generic error events (close abnormal / parse failure /
   * etc.). */
  errorCount: number;
  /** Total number of WS messages received from the server. */
  messagesReceived: number;
  /** Subset of `messagesReceived` whose `type` field parsed as
   * `"debug_snapshot"`. */
  debugSnapshotsReceived: number;
  /** Total number of `debug_snapshot` requests this observer has SENT
   * (only ever non-zero in pull-mode). */
  debugSnapshotsSent: number;
  /** Sanitized last error string for display. `null` if no error has
   * occurred. */
  lastError: string | null;
  /** Defensively-extracted last-snapshot summary (5 known-safe fields).
   * `null` until first `debug_snapshot` is received. */
  summary: WsSnapshotSummary | null;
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
  /** Phase 4A-iii: rolling read-only window of the most recent latency
   * samples (ms), tail-biased. Defensive copy returned by
   * `EndpointStats.snapshot()`; mutating this array does NOT feed back
   * into the tracker. Empty array on the first frame before any record
   * call. Max length is `EndpointStats.WINDOW_SIZE` (currently 24). */
  recentMs: number[];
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
