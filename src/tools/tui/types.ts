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
}

export const HISTORY_CAP_DEFAULT = 5;

export const READ_ONLY_BANNER =
  "READ-ONLY MODE v1 · no POST · no inject · no mutation";
