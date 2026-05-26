/**
 * himo-tui Phase 1 — zero-dependency read-only HTTP GET helper.
 *
 * Hard constraints (per WP-A5-PHASE-1-IMPLEMENT kickoff + DEC-075):
 *  - method is hard-coded to GET; this module exposes no other verbs.
 *  - no POST / PUT / DELETE / PATCH path exists in this module.
 *  - no request body is ever sent.
 *  - no cookies / auth headers / credentials are added.
 *  - no localStorage / no disk write happens here.
 *
 * Built on the Node 18+ global `fetch` (project targets Node 22 per
 * `@types/node` ^22.x; no new npm dependency is introduced). Times out
 * via `AbortController`. Errors are converted into a typed
 * `FetchOutcome` rather than thrown, so the render layer can display a
 * `read-only error` row without an unhandled stack trace.
 */

import type {
  FetchOutcome,
  HealthResponse,
  HistoryResponse,
  LatestResponse,
  SnapshotFetcher,
} from "./types.js";

const DEFAULT_TIMEOUT_MS = 2000;

export async function getJson<T>(
  baseUrl: string,
  path: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<FetchOutcome<T>> {
  const url = joinUrl(baseUrl, path);
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
      signal: controller.signal,
    });
    const latencyMs = Date.now() - startedAt;
    if (!res.ok) {
      return {
        ok: false,
        data: null,
        status: res.status,
        latencyMs,
        error: `HTTP ${res.status}`,
      };
    }
    const json = (await res.json()) as T;
    return { ok: true, data: json, status: res.status, latencyMs, error: null };
  } catch (err) {
    const latencyMs = Date.now() - startedAt;
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, data: null, status: null, latencyMs, error: msg };
  } finally {
    clearTimeout(timer);
  }
}

function joinUrl(base: string, path: string): string {
  const b = base.replace(/\/+$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${b}${p}`;
}

/** Phase 2 — read-only HTTP fetcher bound to a single target base URL.
 *
 * Each method is a thin wrapper over `getJson` against a fixed runtime
 * endpoint. No mutation verb exists in this module. The set of bound paths
 * is closed:
 *   - GET /health
 *   - GET /api/dev/roadshow/latest
 *   - GET /api/dev/roadshow/history
 *
 * Returning a typed `SnapshotFetcher` makes the poller testable: `mock.ts`
 * provides an equivalent in-memory fetcher with the same interface.
 */
export function createHttpFetcher(
  target: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): SnapshotFetcher {
  return {
    getHealth: () => getJson<HealthResponse>(target, "/health", timeoutMs),
    getLatest: () =>
      getJson<LatestResponse>(target, "/api/dev/roadshow/latest", timeoutMs),
    getHistory: () =>
      getJson<HistoryResponse>(target, "/api/dev/roadshow/history", timeoutMs),
  };
}

/** Heuristic — does the failure look like a fetch abort / network timeout? */
export function isTimeoutError(error: string | null | undefined): boolean {
  if (error == null) return false;
  return /abort|timeout/i.test(error);
}
