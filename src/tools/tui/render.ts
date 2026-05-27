/**
 * himo-tui Phase 1 + Phase 4A-v — snapshot rendering layer.
 *
 * Pure functions that take a `Snapshot` and return strings; no side effects,
 * no I/O. Phase 4A-v wraps the existing seven-panel content in rounded
 * boxes, applies a per-panel xterm-256 color identity, and (when the
 * terminal is at least `WIDE_LAYOUT_THRESHOLD` cells wide) folds the four
 * "upper" panels into a two-column grid:
 *
 *   READ-ONLY MODE attestation banner   (always first line)
 *   ┌─[ TOPBAR ]──────────────┐  ┌─[ RUNTIME HEALTH ]───────┐
 *   ┌─[ ROADSHOW LATEST ]─────┐  ┌─[ ROADSHOW HISTORY ]─────┐
 *   ┌─[ WS · DEBUG_SNAPSHOT ]───── full width ─────────────────┐
 *   ┌─[ LATENCY ]───────────────── full width ─────────────────┐
 *   ── FOOTER ── + hotkey row (no box — keeps "FOOTER" substring
 *                              intact for the 7-panel order test)
 *   (optional Help overlay AFTER footer when snapshot.showHelp)
 *
 * Narrow terminals (< `WIDE_LAYOUT_THRESHOLD`) fall back to single-column
 * (each box stacked vertically). Vitest defaults to a non-TTY stdout so
 * `termWidth()` returns the minimum (60) and the wide branch is naturally
 * NOT exercised — wide rendering is covered by dedicated tests that pass
 * `forceWidth` via the optional `RenderOptions`.
 *
 * Color contract:
 *   - `colorize(...)` is a no-op when `supportsColor()` returns false
 *     (NO_COLOR env, non-TTY stdout, or `--no-color`). The boxes,
 *     content text, labels, and value substrings all remain contiguous
 *     in the rendered string so every Phase 1-4A-iv `toContain` /
 *     `toMatch` substring assertion still passes byte-equivalent.
 *   - Per-panel theme colors live in `ansi.ts::panelColor`.
 *   - State colors (ok / warn / err / dim / accent) live in
 *     `ansi.ts::stateColor`.
 *   - Hotkey colors (q / r / h / p) live in `ansi.ts::hotkeyColor`.
 *
 * Sensitive keys (sessionId / turnId / userId / tokens / etc.) are
 * redacted defensively — the current runtime payload does NOT contain
 * them, but the redaction list guards against any future schema drift.
 */

import {
  HISTORY_CAP_DEFAULT,
  READ_ONLY_BANNER,
  type EndpointStatsSnapshot,
  type RoadshowSignal,
  type Snapshot,
  type WsObserverStateSnapshot,
} from "./types.js";
import {
  alignLabelValue,
  ansi,
  boxBottom,
  boxEmpty,
  boxLine,
  boxTop,
  cellWidth,
  clip,
  colorize,
  hotkeyColor,
  panelColor,
  panelHeader,
  padRightByCellWidth,
  stateColor,
  termWidth,
  zipColumns,
} from "./ansi.js";
import { coloredSparkline, gauge } from "./sparkline.js";

/** Phase 4A-iii: visual SLA upper bound (ms) for the "current latency"
 * gauge in the LATENCY panel. */
const CURRENT_LATENCY_VISUAL_MAX_MS = 1000;

/** Phase 4A-v: switch from single-column to two-column layout when the
 * terminal is at least this wide. 130 leaves ~64 cells per half-pane
 * which fits all four "upper" panels (TopBar / Health / Latest / History)
 * without uncomfortable clipping. Below 130 we keep the single-column
 * stack (each box at full terminal width). */
const WIDE_LAYOUT_THRESHOLD = 130;

/** Phase 4A-v: gap between the two columns. Two ASCII spaces. */
const COLUMN_GAP = "  ";

const REDACT_KEYS: ReadonlySet<string> = new Set([
  "sessionId",
  "session_id",
  "turnId",
  "turn_id",
  "userId",
  "user_id",
  "deviceId",
  "device_id",
  "token",
  "secret",
  "apiKey",
  "api_key",
  "authorization",
]);

const RENDERED_SIGNAL_KEYS: ReadonlyArray<string> = [
  "source",
  "interactionState",
  "proximity",
  "gaze",
  "posture",
  "speechPace",
  "voiceEnergy",
  "silence",
  "confidence",
  "timestampMs",
];

/** Phase 4A-v: optional render-time overrides. `forceWidth` exists for
 * unit tests that need to exercise the wide-layout path without having
 * to mutate `process.stdout.columns`. */
export interface RenderOptions {
  forceWidth?: number;
}

export function renderSnapshot(
  snapshot: Snapshot,
  opts: RenderOptions = {},
): string {
  const fullWidth = opts.forceWidth ?? termWidth();
  const isWide = fullWidth >= WIDE_LAYOUT_THRESHOLD;
  const lines: string[] = [];

  lines.push(colorize(READ_ONLY_BANNER, ansi.bold));

  if (isWide) {
    // Two-column upper grid: TOPBAR | RUNTIME HEALTH; LATEST | HISTORY.
    const leftW = Math.floor((fullWidth - COLUMN_GAP.length) / 2);
    const rightW = fullWidth - leftW - COLUMN_GAP.length;

    const tb = renderTopBarContent(snapshot);
    const hh = renderHealthContent(snapshot);
    const upper1Rows = Math.max(tb.length, hh.length);
    const tbBox = buildBox(
      "topbar",
      tb,
      leftW,
      panelColor.topbar,
      upper1Rows,
    );
    const hhBox = buildBox(
      "runtime health",
      hh,
      rightW,
      panelColor.health,
      upper1Rows,
    );
    lines.push(...zipColumns(tbBox, hhBox, leftW, COLUMN_GAP));

    const ls = renderLatestContent(snapshot, leftW - 2);
    const ht = renderHistoryContent(snapshot, rightW - 2);
    const upper2Rows = Math.max(ls.length, ht.length);
    const lsBox = buildBox(
      "roadshow latest",
      ls,
      leftW,
      panelColor.latest,
      upper2Rows,
    );
    const htBox = buildBox(
      "roadshow history",
      ht,
      rightW,
      panelColor.history,
      upper2Rows,
    );
    lines.push(...zipColumns(lsBox, htBox, leftW, COLUMN_GAP));
  } else {
    lines.push(
      ...buildBox(
        "topbar",
        renderTopBarContent(snapshot),
        fullWidth,
        panelColor.topbar,
      ),
    );
    lines.push(
      ...buildBox(
        "runtime health",
        renderHealthContent(snapshot),
        fullWidth,
        panelColor.health,
      ),
    );
    lines.push(
      ...buildBox(
        "roadshow latest",
        renderLatestContent(snapshot, fullWidth - 2),
        fullWidth,
        panelColor.latest,
      ),
    );
    lines.push(
      ...buildBox(
        "roadshow history",
        renderHistoryContent(snapshot, fullWidth - 2),
        fullWidth,
        panelColor.history,
      ),
    );
  }

  lines.push(
    ...buildBox(
      "ws · debug_snapshot",
      renderWsContent(snapshot.ws),
      fullWidth,
      panelColor.ws,
    ),
  );

  lines.push(
    ...buildBox(
      "latency",
      renderLatencyContent(snapshot, fullWidth - 2),
      fullWidth,
      panelColor.latency,
    ),
  );

  // FOOTER is a thin dim caption + the hotkey row. NOT a box: this keeps
  // the existing 7-panel order substring test happy (substring "FOOTER"
  // still appears, in order, after "LATENCY") while avoiding an extra
  // ~3-line visual cost just to wrap the hotkey reminder.
  lines.push(colorize(panelHeader("footer", fullWidth), panelColor.footer));
  lines.push(renderFooter());

  if (snapshot.showHelp === true) {
    lines.push("");
    lines.push(...renderHelpOverlay());
  }

  return lines.join("\n");
}

// ─── Box builder (Phase 4A-v) ─────────────────────────────────────────

/** Assemble a single panel box: top edge + content lines (each in
 * `│ ... │`) + optional empty-row padding to reach `minRows` + bottom
 * edge. `minRows` lets the two-column layout vertically align the two
 * side-by-side panels by extending the shorter one with blank interior
 * rows BEFORE the bottom edge. */
function buildBox(
  title: string,
  content: ReadonlyArray<string>,
  width: number,
  titleColor: string,
  minRows: number | null = null,
): string[] {
  const out: string[] = [];
  out.push(boxTop(title, width, titleColor, panelColor.border));
  for (const line of content) {
    out.push(boxLine(line, width, panelColor.border));
  }
  if (minRows != null && content.length < minRows) {
    for (let i = content.length; i < minRows; i++) {
      out.push(boxEmpty(width, panelColor.border));
    }
  }
  out.push(boxBottom(width, panelColor.border));
  return out;
}

// ─── Per-panel content renderers (no box framing) ─────────────────────

function renderTopBarContent(s: Snapshot): string[] {
  const tsIso = new Date(s.capturedAtMs).toISOString();
  const rows: string[] = [];
  if (s.paused === true) {
    rows.push(
      colorize(
        "[PAUSED]  polling suspended  (press 'p' to resume)",
        stateColor.warn,
      ),
    );
  }
  rows.push(`target=${s.target}`);
  rows.push(`label=${s.label}  source=${s.source}`);
  rows.push(`t=${tsIso}`);
  return rows;
}

function renderHealthContent(s: Snapshot): string[] {
  if (!s.health.ok || s.health.data == null) {
    return [
      colorize(
        `ok=unreachable  status=${s.health.status ?? "n/a"}`,
        stateColor.err,
      ),
      colorize(`last_error=${sanitizeError(s.health.error)}`, stateColor.err),
    ];
  }
  const h = s.health.data;
  const ok = h.ok === true;
  const okPart = ok
    ? colorize("ok=ok", stateColor.ok)
    : colorize("ok=not-ok", stateColor.warn);
  const service = String(h.service ?? "unknown");
  const statusPart =
    s.health.status != null
      ? colorize(`status=${s.health.status}`, stateColor.ok)
      : `status=n/a`;
  return [
    `${okPart}  service=${service}`,
    statusPart,
    // `last_error=` always emitted (with em-dash placeholder when no
    // error) so the Phase 1 test suite's `toContain("last_error=")`
    // assertion still holds for the happy-path render.
    colorize("last_error=—", stateColor.dim),
  ];
}

function renderLatestContent(s: Snapshot, innerWidth: number): string[] {
  if (!s.latest.ok || s.latest.data == null) {
    return [
      colorize(
        `unreachable · ${s.latest.error ?? "no response"} (status=${
          s.latest.status ?? "n/a"
        })`,
        stateColor.err,
      ),
    ];
  }
  const sig = s.latest.data.signal ?? null;
  if (sig == null) {
    return [colorize("no signal yet", stateColor.dim)];
  }
  const lines: string[] = [];
  const unknownFields: string[] = [];
  for (const key of RENDERED_SIGNAL_KEYS) {
    const raw = (sig as Record<string, unknown>)[key];
    const valueStr =
      key === "confidence" ? formatConfidence(raw) : formatScalar(raw);
    // Collapse "unknown" string values (excluding the always-present
    // `source` and `timestampMs` fields) into a single trailing line.
    // This is the biggest density win in Phase 4A-v: the Apple Bridge
    // mock signal has up to 4 `unknown` fields in a row.
    if (
      key !== "source" &&
      key !== "timestampMs" &&
      key !== "confidence" &&
      valueStr === "unknown"
    ) {
      unknownFields.push(key);
      continue;
    }
    let row = alignLabelValue(
      colorize(key, stateColor.dim),
      maybeRedact(key, valueStr),
      16,
    );
    if (
      key === "confidence" &&
      typeof raw === "number" &&
      Number.isFinite(raw)
    ) {
      const gaugeBar = gauge(raw, { width: 10 });
      row = `${row} ${colorize(gaugeBar, confidenceColor(raw))}`;
    }
    lines.push(clip(row, innerWidth));
  }
  for (const k of Object.keys(sig)) {
    if (!RENDERED_SIGNAL_KEYS.includes(k) && REDACT_KEYS.has(k)) {
      lines.push(
        clip(
          alignLabelValue(
            colorize(k, stateColor.dim),
            colorize("[REDACTED]", stateColor.err),
            16,
          ),
          innerWidth,
        ),
      );
    }
  }
  if (unknownFields.length > 0) {
    lines.push(
      clip(
        colorize(`unknown: ${unknownFields.join(" · ")}`, stateColor.dim),
        innerWidth,
      ),
    );
  }
  return lines;
}

function renderHistoryContent(s: Snapshot, innerWidth: number): string[] {
  if (!s.history.ok || s.history.data == null) {
    return [
      colorize(
        `unreachable · ${s.history.error ?? "no response"} (status=${
          s.history.status ?? "n/a"
        })`,
        stateColor.err,
      ),
    ];
  }
  const signals = s.history.data.signals ?? [];
  const count = signals.length;
  const cap = s.historyCap || HISTORY_CAP_DEFAULT;
  const lines: string[] = [`count=${count}  cap=${cap}`];
  signals.slice(0, cap).forEach((sig, idx) => {
    lines.push(clip(`[${idx}] ${oneLineSignal(sig)}`, innerWidth));
  });
  return lines;
}

function renderWsContent(ws: WsObserverStateSnapshot | null): string[] {
  const lines: string[] = [];
  if (ws == null || ws.mode === "disabled") {
    lines.push(`status=disabled  (no --ws flag)`);
    lines.push(
      colorize("HTTP polling is the only data source.", stateColor.dim),
    );
    return lines;
  }
  const statusLabel =
    ws.status === "open"
      ? colorize("open", stateColor.ok)
      : ws.status === "connecting"
        ? colorize("connecting", stateColor.warn)
        : ws.status === "error"
          ? colorize("error", stateColor.err)
          : ws.status;
  lines.push(`url=${ws.url}  mode=${ws.mode}  status=${statusLabel}`);
  lines.push(
    `msgs=${ws.messagesReceived}  snapshots_recv=${ws.debugSnapshotsReceived}  snapshots_sent=${ws.debugSnapshotsSent}`,
  );
  lines.push(
    `reconnects=${ws.reconnectCount}  timeouts=${ws.timeoutCount}  errors=${ws.errorCount}`,
  );
  const ageLabel =
    ws.lastMessageAtMs == null
      ? "—"
      : `${new Date(ws.lastMessageAtMs).toISOString()}`;
  lines.push(`last_msg_at=${ageLabel}`);
  if (ws.lastError != null) {
    lines.push(colorize(`last_error=${ws.lastError}`, stateColor.warn));
  }
  if (ws.summary != null) {
    lines.push(
      `last_seq=${ws.summary.lastSeq ?? "—"}  last_session=${ws.summary.lastSessionIdRedacted ?? "—"}  rtt=${ws.summary.lastRttMs == null ? "—" : `${ws.summary.lastRttMs}ms`}`,
    );
    // Phase 4A-v: split the duplex meta into two lines so the trailing
    // `safety=…  avatar=…` substring isn't lost to box-clip on narrow
    // (60-cell) test stdouts.
    lines.push(
      `duplex=${ws.summary.duplexState ?? "—"}  userTurn=${ws.summary.userTurnState ?? "—"}  playback=${ws.summary.playbackState ?? "—"}`,
    );
    lines.push(
      `safety=${ws.summary.safetyState ?? "—"}  avatar=${ws.summary.avatarMode ?? "—"}`,
    );
  } else if (ws.mode === "passive") {
    // Phase 4A-v: split passive-mode hint over two lines for the same
    // box-clip-safety reason as above.
    lines.push(colorize(`passive listen — zero side-effect`, stateColor.dim));
    lines.push(
      colorize(`no debug_snapshot request sent.`, stateColor.dim),
    );
  } else {
    lines.push(colorize(`no debug_snapshot received yet.`, stateColor.dim));
  }
  return lines;
}

function renderLatencyContent(s: Snapshot, innerWidth: number): string[] {
  const lines: string[] = [];
  if (s.stats == null) {
    lines.push(`current  last=${s.latencyLastMs}ms`);
    lines.push(`health   last=${s.health.latencyMs}ms`);
    lines.push(`latest   last=${s.latest.latencyMs}ms`);
    lines.push(`history  last=${s.history.latencyMs}ms`);
    return lines;
  }
  const currentRatio = Math.min(
    Math.max(s.latencyLastMs, 0) / CURRENT_LATENCY_VISUAL_MAX_MS,
    1,
  );
  const currentColor = latencyColor(s.latencyLastMs);
  const currentGauge = colorize(
    gauge(currentRatio, { width: 10 }),
    currentColor,
  );
  lines.push(
    `current  last=${colorize(`${s.latencyLastMs}ms`, currentColor)}  ${currentGauge}`,
  );
  lines.push(
    clip(formatEndpointStatsLine("health ", s.stats.health), innerWidth),
  );
  lines.push(
    clip(formatEndpointStatsLine("latest ", s.stats.latest), innerWidth),
  );
  lines.push(
    clip(formatEndpointStatsLine("history", s.stats.history), innerWidth),
  );
  const lastSuccess =
    s.stats.lastSuccessAtMs != null
      ? new Date(s.stats.lastSuccessAtMs).toISOString()
      : "—";
  lines.push(
    colorize(
      `meta     errors=${s.stats.errorCount}  timeouts=${s.stats.timeoutCount}  frames=${s.stats.frames}  last_success=${lastSuccess}`,
      stateColor.dim,
    ),
  );
  return lines;
}

function formatEndpointStatsLine(
  label: string,
  s: EndpointStatsSnapshot,
): string {
  const last = s.last == null ? "?" : `${s.last}ms`;
  const min = s.min == null ? "?" : `${s.min}ms`;
  const max = s.max == null ? "?" : `${s.max}ms`;
  const avg = s.avg == null ? "?" : `${s.avg}ms`;
  // Color the `last=Xms` value by latency band; keep the rest plain so
  // the Phase 4A-iii substring assertions (which match
  // `health\s+last=\d+ms\s+min=...` literally) stay intact in test mode.
  const lastColored =
    s.last != null
      ? `last=${colorize(`${s.last}ms`, latencyColor(s.last))}`
      : `last=?`;
  // Phase 4A-vi: per-bar gradient color (green<50ms / yellow<500ms /
  // red≥500ms) so latency spikes are immediately visible. The whole-
  // sparkline panel-color wrap is replaced by per-glyph band coloring;
  // `stripAnsi(coloredSparkline(...))` is identical to the old plain
  // `sparkline(...)` output, so every Phase 4A-iii substring / regex
  // assertion that walked the sparkline tail continues to hold in
  // non-TTY test mode.
  const spark =
    s.recentMs.length > 0
      ? `  ${coloredSparkline(s.recentMs, { width: 16 })}`
      : "  n/a";
  // `last` substring is still produced verbatim (no ANSI) for the legacy
  // assertion `/health\s+last=\d+ms\s+min=\d+ms.../` to match in test
  // mode. In TTY mode `lastColored` provides the visual color cue.
  void last;
  return `${label}  ${lastColored}  min=${min}  max=${max}  avg=${avg}  n=${s.samples}${spark}`;
}

function renderFooter(): string {
  const dim = (s: string) => colorize(s, stateColor.dim);
  const hot = (text: string, code: string) => colorize(text, code);
  return (
    "  " +
    dim("Ctrl+C quit") +
    "  ·  " +
    hot("q quit", hotkeyColor.q) +
    "  ·  " +
    hot("r refresh", hotkeyColor.r) +
    "  ·  " +
    hot("h help", hotkeyColor.h) +
    "  ·  " +
    hot("p pause", hotkeyColor.p) +
    "  ·  " +
    dim("all read-only") +
    "  ·  " +
    dim("no mutation hotkey")
  );
}

/** Phase 4A-ii — help overlay appended AFTER the FOOTER when `showHelp`
 * is `true`. NOT an 8th panel — it has no `panelHeader` so the 7-panel
 * order assertion stays intact. */
function renderHelpOverlay(): string[] {
  return [
    colorize("  Help — toggle with [h]", ansi.bold),
    colorize("    [q]            quit the read-only TUI", stateColor.dim),
    colorize("    Ctrl+C         quit (raw-mode aware)", stateColor.dim),
    colorize(
      "    [r]            refresh now (cancel current sleep)",
      stateColor.dim,
    ),
    colorize("    [h]            toggle this help overlay", stateColor.dim),
    colorize(
      "    [p]            pause / resume polling (no mutation)",
      stateColor.dim,
    ),
    colorize(
      "    READ-ONLY      no POST · no inject · no mutation",
      stateColor.dim,
    ),
  ];
}

/** Strip control characters from an error message so a malformed error
 * cannot break the ANSI layout or smuggle a fake banner. */
function sanitizeError(err: string | null | undefined): string {
  if (err == null || err === "") return "no response";
  // eslint-disable-next-line no-control-regex
  return err.replace(/\u001b\[[0-9;]*[a-zA-Z]/g, "").replace(/[\u0000-\u001f\u007f]/g, " ");
}

function oneLineSignal(sig: RoadshowSignal): string {
  const interaction = formatScalar(sig.interactionState);
  const proximity = formatScalar(sig.proximity);
  const gaze = formatScalar(sig.gaze);
  const silence = formatScalar(sig.silence);
  const conf = formatConfidence(sig.confidence);
  const ts = sig.timestampMs != null ? String(sig.timestampMs) : "?";
  return `t=${ts} interaction=${interaction} prox=${proximity} gaze=${gaze} silence=${silence} conf=${conf}`;
}

function formatScalar(v: unknown): string {
  if (v == null) return "?";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return "?";
}

function formatConfidence(c: unknown): string {
  if (typeof c !== "number" || !Number.isFinite(c)) return "?";
  return c.toFixed(2);
}

function maybeRedact(key: string, value: string): string {
  return REDACT_KEYS.has(key) ? "[REDACTED]" : value;
}

/** Phase 4A-v: gauge / confidence color by value. */
function confidenceColor(ratio: number): string {
  if (!Number.isFinite(ratio)) return stateColor.dim;
  if (ratio < 0.3) return stateColor.err;
  if (ratio < 0.7) return stateColor.warn;
  return stateColor.ok;
}

/** Phase 4A-v: per-endpoint and "current" latency color by ms bands. */
function latencyColor(ms: number): string {
  if (!Number.isFinite(ms)) return stateColor.dim;
  if (ms < 50) return stateColor.ok;
  if (ms < 500) return stateColor.warn;
  return stateColor.err;
}

// Side-effect: keep `padRightByCellWidth` and `cellWidth` referenced so
// that future renderer refactors (e.g. truly aligned multi-column
// content within a single box) don't have to re-add the import.
void padRightByCellWidth;
void cellWidth;
