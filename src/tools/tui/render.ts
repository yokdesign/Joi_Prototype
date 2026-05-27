/**
 * himo-tui Phase 1 — snapshot rendering layer.
 *
 * Pure functions that take a `Snapshot` and return strings; no side effects,
 * no I/O. Layout produces six panels in stable order:
 *
 *   0. READ-ONLY MODE attestation banner (must be the first printed line)
 *   1. TopBar — target / label / source / timestamp
 *   2. Runtime health — `/health` response summary
 *   3. Roadshow latest — `/api/dev/roadshow/latest` signal fields
 *   4. Roadshow history — count + cap=5 + capped list
 *   5. Latency — last-snapshot ms and per-endpoint ms
 *   6. Footer — Phase 2 hotkey placeholders (all reads, no actions)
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
  clip,
  colorize,
  panelHeader,
  termWidth,
} from "./ansi.js";
import { gauge, sparkline } from "./sparkline.js";

/** Phase 4A-iii: visual SLA upper bound (ms) for the "current latency"
 * gauge in the LATENCY panel. Picked as a generous 1-second envelope
 * so a healthy local-loop frame (~30 ms) shows as a near-empty bar,
 * while a degraded frame (~700 ms) shows as a mostly-filled bar.
 * Purely a render cue; does not feed back into any policy. */
const CURRENT_LATENCY_VISUAL_MAX_MS = 1000;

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

export function renderSnapshot(snapshot: Snapshot): string {
  const width = termWidth();
  const lines: string[] = [];

  lines.push(colorize(READ_ONLY_BANNER, ansi.bold));
  lines.push(panelHeader("topbar", width));
  lines.push(...renderTopBar(snapshot, width));

  lines.push(panelHeader("runtime health", width));
  lines.push(...renderHealth(snapshot));

  lines.push(panelHeader("roadshow latest", width));
  lines.push(...renderLatest(snapshot, width));

  lines.push(panelHeader("roadshow history", width));
  lines.push(...renderHistory(snapshot, width));

  lines.push(panelHeader("ws · debug_snapshot", width));
  lines.push(...renderWs(snapshot.ws));

  lines.push(panelHeader("latency", width));
  lines.push(...renderLatency(snapshot));

  lines.push(panelHeader("footer", width));
  lines.push(renderFooter());

  if (snapshot.showHelp === true) {
    lines.push("");
    lines.push(...renderHelpOverlay());
  }

  return lines.join("\n");
}

function renderTopBar(s: Snapshot, width: number): string[] {
  const tsIso = new Date(s.capturedAtMs).toISOString();
  const rows: string[] = [];
  if (s.paused === true) {
    rows.push(
      colorize(
        "  [PAUSED]  polling suspended  (press 'p' to resume)",
        ansi.fg.yellow,
      ),
    );
  }
  const entries: Array<[string, string]> = [
    ["target", s.target],
    ["label", s.label],
    ["source", s.source],
    ["t", tsIso],
  ];
  for (const [k, v] of entries) {
    rows.push(clip(`  ${k}=${v}`, width));
  }
  return rows;
}

function renderHealth(s: Snapshot): string[] {
  const lines: string[] = [];
  lines.push(`  target=${s.target}`);
  if (!s.health.ok || s.health.data == null) {
    lines.push(
      colorize(
        `  ok=unreachable  status=${s.health.status ?? "n/a"}`,
        ansi.fg.yellow,
      ),
    );
    lines.push(
      colorize(`  last_error=${sanitizeError(s.health.error)}`, ansi.fg.yellow),
    );
    return lines;
  }
  const h = s.health.data;
  const ok = h.ok === true;
  const okLabel = ok
    ? colorize("ok", ansi.fg.green)
    : colorize("not-ok", ansi.fg.yellow);
  const service = String(h.service ?? "unknown");
  lines.push(
    `  ok=${okLabel}  service=${service}  status=${s.health.status ?? "n/a"}`,
  );
  lines.push(`  last_error=—`);
  return lines;
}

function renderLatest(s: Snapshot, width: number): string[] {
  if (!s.latest.ok || s.latest.data == null) {
    return [
      colorize(
        `  unreachable · ${s.latest.error ?? "no response"} (status=${
          s.latest.status ?? "n/a"
        })`,
        ansi.fg.yellow,
      ),
    ];
  }
  const sig = s.latest.data.signal ?? null;
  if (sig == null) {
    return [colorize("  no signal yet", ansi.fg.gray)];
  }
  const lines: string[] = [];
  for (const key of RENDERED_SIGNAL_KEYS) {
    const raw = (sig as Record<string, unknown>)[key];
    const value =
      key === "confidence" ? formatConfidence(raw) : formatScalar(raw);
    let row = alignLabelValue(key, maybeRedact(key, value), 16);
    if (
      key === "confidence" &&
      typeof raw === "number" &&
      Number.isFinite(raw)
    ) {
      row += ` ${gauge(raw, { width: 10 })}`;
    }
    lines.push(clip(`  ${row}`, width));
  }
  for (const k of Object.keys(sig)) {
    if (!RENDERED_SIGNAL_KEYS.includes(k) && REDACT_KEYS.has(k)) {
      lines.push(clip(`  ${alignLabelValue(k, "[REDACTED]", 16)}`, width));
    }
  }
  return lines;
}

function renderHistory(s: Snapshot, width: number): string[] {
  if (!s.history.ok || s.history.data == null) {
    return [
      colorize(
        `  unreachable · ${s.history.error ?? "no response"} (status=${
          s.history.status ?? "n/a"
        })`,
        ansi.fg.yellow,
      ),
    ];
  }
  const signals = s.history.data.signals ?? [];
  const count = signals.length;
  const cap = s.historyCap || HISTORY_CAP_DEFAULT;
  const lines: string[] = [`  count=${count}  cap=${cap}`];
  signals.slice(0, cap).forEach((sig, idx) => {
    lines.push(clip(`  [${idx}] ${oneLineSignal(sig)}`, width));
  });
  return lines;
}

function renderWs(ws: WsObserverStateSnapshot | null): string[] {
  const lines: string[] = [];
  if (ws == null || ws.mode === "disabled") {
    lines.push(`  status=disabled  (no --ws flag)`);
    lines.push(colorize(`  HTTP polling is the only data source.`, ansi.dim));
    return lines;
  }
  const statusLabel =
    ws.status === "open"
      ? colorize("open", ansi.fg.green)
      : ws.status === "connecting"
        ? colorize("connecting", ansi.fg.yellow)
        : ws.status === "error"
          ? colorize("error", ansi.fg.yellow)
          : ws.status;
  lines.push(`  url=${ws.url}  mode=${ws.mode}  status=${statusLabel}`);
  lines.push(
    `  msgs=${ws.messagesReceived}  snapshots_recv=${ws.debugSnapshotsReceived}  snapshots_sent=${ws.debugSnapshotsSent}`,
  );
  lines.push(
    `  reconnects=${ws.reconnectCount}  timeouts=${ws.timeoutCount}  errors=${ws.errorCount}`,
  );
  const ageLabel =
    ws.lastMessageAtMs == null
      ? "—"
      : `${new Date(ws.lastMessageAtMs).toISOString()}`;
  lines.push(`  last_msg_at=${ageLabel}`);
  if (ws.lastError != null) {
    lines.push(colorize(`  last_error=${ws.lastError}`, ansi.fg.yellow));
  }
  if (ws.summary != null) {
    lines.push(`  last_seq=${ws.summary.lastSeq ?? "—"}  last_session=${ws.summary.lastSessionIdRedacted ?? "—"}  rtt=${ws.summary.lastRttMs == null ? "—" : `${ws.summary.lastRttMs}ms`}`);
    lines.push(
      `  duplex=${ws.summary.duplexState ?? "—"}  userTurn=${ws.summary.userTurnState ?? "—"}  playback=${ws.summary.playbackState ?? "—"}  safety=${ws.summary.safetyState ?? "—"}  avatar=${ws.summary.avatarMode ?? "—"}`,
    );
  } else if (ws.mode === "passive") {
    lines.push(
      colorize(
        `  passive listen — no debug_snapshot request sent (zero side-effect).`,
        ansi.dim,
      ),
    );
  } else {
    lines.push(colorize(`  no debug_snapshot received yet.`, ansi.dim));
  }
  return lines;
}

function renderLatency(s: Snapshot): string[] {
  const lines: string[] = [];
  if (s.stats == null) {
    lines.push(`  current  last=${s.latencyLastMs}ms`);
    lines.push(`  health   last=${s.health.latencyMs}ms`);
    lines.push(`  latest   last=${s.latest.latencyMs}ms`);
    lines.push(`  history  last=${s.history.latencyMs}ms`);
    return lines;
  }
  const currentRatio = Math.min(
    Math.max(s.latencyLastMs, 0) / CURRENT_LATENCY_VISUAL_MAX_MS,
    1,
  );
  lines.push(
    `  current  last=${s.latencyLastMs}ms  ${gauge(currentRatio, { width: 10 })}`,
  );
  lines.push(formatEndpointStatsLine("health ", s.stats.health));
  lines.push(formatEndpointStatsLine("latest ", s.stats.latest));
  lines.push(formatEndpointStatsLine("history", s.stats.history));
  lines.push(
    `  errors=${s.stats.errorCount}  timeouts=${s.stats.timeoutCount}  frames=${s.stats.frames}`,
  );
  const lastSuccess =
    s.stats.lastSuccessAtMs != null
      ? new Date(s.stats.lastSuccessAtMs).toISOString()
      : "—";
  lines.push(`  last_success=${lastSuccess}`);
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
  const spark =
    s.recentMs.length > 0
      ? `  ${sparkline(s.recentMs, { width: 16 })}`
      : "  n/a";
  return `  ${label}  last=${last}  min=${min}  max=${max}  avg=${avg}  n=${s.samples}${spark}`;
}

function renderFooter(): string {
  return colorize(
    "  Ctrl+C quit  ·  q quit  ·  r refresh  ·  h help  ·  p pause  ·  all read-only  ·  no mutation hotkey",
    ansi.dim,
  );
}

/** Phase 4A-ii — help overlay appended AFTER the FOOTER when `showHelp`
 * is `true`. NOT an 8th panel — it has no `panelHeader` so the 7-panel
 * order assertion stays intact. All hotkeys are read-only (q/r/h/p +
 * Ctrl+C); no mutation, no inject, no roadshow signal. */
function renderHelpOverlay(): string[] {
  return [
    colorize("  Help — toggle with [h]", ansi.bold),
    colorize("    [q]            quit the read-only TUI", ansi.dim),
    colorize("    Ctrl+C         quit (raw-mode aware)", ansi.dim),
    colorize("    [r]            refresh now (cancel current sleep)", ansi.dim),
    colorize("    [h]            toggle this help overlay", ansi.dim),
    colorize("    [p]            pause / resume polling (no mutation)", ansi.dim),
    colorize(
      "    READ-ONLY      no POST · no inject · no mutation",
      ansi.dim,
    ),
  ];
}

/** Strip control characters from an error message so a malformed error
 * cannot break the ANSI layout or smuggle a fake banner. */
function sanitizeError(err: string | null | undefined): string {
  if (err == null || err === "") return "no response";
  // Remove ASCII control bytes (0x00–0x1F + 0x7F) and ANSI escape sequences.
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
