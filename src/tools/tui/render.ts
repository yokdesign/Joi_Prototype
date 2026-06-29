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
  type GlobalObservationFrame,
  type LatencyMatrixRow,
  type ProbeStatus,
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

const FLIGHT_DECK_VERSION = "v0.1.0";
const MODEL_ROOT_LABEL = "/data/joi-voice-lab/models";
const CARD_GAP = "  ";
const PANEL_MIN_ROWS = 10;

export function renderSnapshot(
  snapshot: Snapshot,
  opts: RenderOptions = {},
): string {
  const fullWidth = opts.forceWidth ?? termWidth(120, 220);
  const isWide = fullWidth >= WIDE_LAYOUT_THRESHOLD;
  const lines: string[] = [];

  lines.push(renderDeckHeader(snapshot, fullWidth));
  lines.push(...renderMetricDeck(snapshot, fullWidth));
  lines.push(renderDeckTabs(fullWidth, snapshot.global ?? null));
  lines.push(colorize("─".repeat(fullWidth), panelColor.border));
  lines.push(...renderDeckPanels(snapshot, fullWidth, isWide));
  lines.push(renderFlightDeckFooter(snapshot, fullWidth));

  if (snapshot.showHelp === true) {
    lines.push("");
    lines.push(...renderHelpOverlay());
  }

  return lines.join("\n");
}

function renderDeckHeader(s: Snapshot, width: number): string {
  const left = colorize("JOI", panelColor.topbar) + " / OPC FLIGHT DECK  " + colorize(FLIGHT_DECK_VERSION, stateColor.dim);
  const mid = colorize(READ_ONLY_BANNER, stateColor.dim);
  const right = colorize("● LIVE", stateColor.ok) + " | " + colorize(s.label.toUpperCase(), panelColor.history) + " | " + formatClock(s.capturedAtMs);
  return joinHeaderSegments(left, mid, right, width);
}

function joinHeaderSegments(left: string, mid: string, right: string, width: number): string {
  const minGap = 3;
  const total = cellWidth(left) + cellWidth(mid) + cellWidth(right) + minGap * 2;
  if (total >= width) {
    return clip(left + "   " + mid + "   " + right, width);
  }
  const remaining = width - cellWidth(left) - cellWidth(mid) - cellWidth(right);
  const leftGap = Math.max(minGap, Math.floor(remaining / 2));
  const rightGap = Math.max(minGap, remaining - leftGap);
  return left + " ".repeat(leftGap) + mid + " ".repeat(rightGap) + right;
}

function renderMetricDeck(s: Snapshot, width: number): string[] {
  const g = s.global ?? null;
  const cards = g != null
    ? [
        { title: "runtime", value: statusLabel(g.runtime.status), line: gaugeLine(statusRatio(g.runtime.status), panelColor.topbar), color: panelColor.topbar },
        { title: "voice", value: `ASR ${g.voicePipeline.asr} / TTS ${g.voicePipeline.tts}`, line: gaugeLine(statusRatio(worstStatus([g.voicePipeline.asr, g.voicePipeline.tts, g.voicePipeline.gemma])), panelColor.health), color: panelColor.health },
        { title: "opc gpu", value: g.opcGpu.gpuCount == null ? g.opcGpu.status.toUpperCase() : `${g.opcGpu.gpuCount} GPU`, line: gaugeLine(statusRatio(g.opcGpu.status), panelColor.history), color: panelColor.history },
        { title: "remote latency", value: latencyCardValue(g), line: gaugeLine(latencyCardRatio(g), panelColor.latency), color: panelColor.latency },
      ]
    : [
        { title: "runtime", value: runtimeStatusValue(s), line: gaugeLine(s.health.ok ? 1 : 0, panelColor.topbar), color: panelColor.topbar },
        { title: "opc gpu", value: "N/A", line: gaugeLine(0, stateColor.dim), color: panelColor.health },
        { title: "model state", value: s.health.ok ? "PENDING" : "BLOCKED", line: gaugeLine(s.health.ok ? 0.35 : 0, stateColor.ok), color: panelColor.history },
        { title: "token throughput", value: String(s.latencyLastMs) + "ms probe", line: gaugeLine(Math.min(Math.max(s.latencyLastMs, 0) / CURRENT_LATENCY_VISUAL_MAX_MS, 1), panelColor.latency), color: panelColor.latency },
      ];
  const cols = width >= 120 ? 4 : 2;
  const rows: string[] = [];
  for (let i = 0; i < cards.length; i += cols) {
    const slice = cards.slice(i, i + cols);
    const cardWidth = Math.floor((width - CARD_GAP.length * (slice.length - 1)) / slice.length);
    const cardBoxes = slice.map((card) => buildBox(card.title, [colorize(card.value, ansi.bold), card.line], cardWidth, card.color, 2, panelColor.border));
    rows.push(...zipMany(cardBoxes, cardWidth, CARD_GAP));
  }
  return rows;
}

function zipMany(columns: ReadonlyArray<ReadonlyArray<string>>, columnWidth: number, gap: string): string[] {
  const rowCount = Math.max(...columns.map((c) => c.length));
  const rows: string[] = [];
  for (let row = 0; row < rowCount; row++) {
    rows.push(columns.map((col) => padRightByCellWidth(col[row] ?? "", columnWidth)).join(gap));
  }
  return rows;
}

function renderDeckTabs(width: number, global: GlobalObservationFrame | null = null): string {
  const tabs = global == null
    ? [
        colorize("1", panelColor.topbar) + " " + colorize("OVERVIEW", ansi.bold),
        colorize("2", stateColor.dim) + " RUNTIME",
        colorize("3", stateColor.dim) + " OPC / MODEL",
        colorize("4", stateColor.dim) + " SAFETY",
      ]
    : [
        colorize("1", panelColor.topbar) + " " + colorize("OVERVIEW", ansi.bold),
        colorize("2", stateColor.dim) + " VOICE PIPELINE",
        colorize("3", stateColor.dim) + " OPC / MODELS",
        colorize("4", stateColor.dim) + " LATENCY",
        colorize("5", stateColor.dim) + " EVIDENCE",
      ];
  return clip("  " + tabs.join("    "), width);
}

function renderDeckPanels(s: Snapshot, width: number, isWide: boolean): string[] {
  if (s.global != null) return renderGlobalDeckPanels(s.global, width);
  if (!isWide) {
    return [
      ...buildDeckPanel("01", "overview", "system vitals", renderOverviewPanel(s, width - 2), width, true),
      ...buildDeckPanel("02", "runtime", "live events", renderRuntimePanel(s, width - 2), width, false),
      ...buildDeckPanel("03", "opc / model", "deployment", renderOpcModelPanel(s, width - 2), width, false),
      ...buildDeckPanel("04", "safety", "system clear", renderSafetyPanel(), width, false),
    ];
  }
  const leftW = Math.floor((width - COLUMN_GAP.length) / 2);
  const rightW = width - leftW - COLUMN_GAP.length;
  const topLeft = buildDeckPanel("01", "overview", "system vitals", renderOverviewPanel(s, leftW - 2), leftW, true);
  const topRight = buildDeckPanel("02", "runtime", "live events", renderRuntimePanel(s, rightW - 2), rightW, false);
  const bottomLeft = buildDeckPanel("03", "opc / model", "deployment", renderOpcModelPanel(s, leftW - 2), leftW, false);
  const bottomRight = buildDeckPanel("04", "safety", "system clear", renderSafetyPanel(), rightW, false);
  return [...zipColumns(topLeft, topRight, leftW, COLUMN_GAP), ...zipColumns(bottomLeft, bottomRight, leftW, COLUMN_GAP)];
}

function buildDeckPanel(id: string, primary: string, secondary: string, content: ReadonlyArray<string>, width: number, active: boolean): string[] {
  const title = id + "  " + primary.toUpperCase() + "  " + secondary.toUpperCase();
  const color = active ? panelColor.topbar : panelColor.border;
  return buildBox(title, content, width, active ? panelColor.topbar : panelColor.footer, PANEL_MIN_ROWS, color);
}

function renderOverviewPanel(s: Snapshot, innerWidth: number): string[] {
  const h = s.health.data;
  const service = h != null ? String(h.service ?? "unknown") : "unknown";
  const status = s.health.status ?? "n/a";
  const historyCount = s.history.data?.signals?.length ?? 0;
  const cap = s.historyCap || HISTORY_CAP_DEFAULT;
  const rows = [
    alignLabelValue(colorize("TARGET", stateColor.dim), "target=" + s.target, 18),
    alignLabelValue(colorize("LABEL", stateColor.dim), "label=" + s.label, 18),
    alignLabelValue(colorize("SOURCE", stateColor.dim), "source=" + s.source, 18),
    alignLabelValue(colorize("SERVICE", stateColor.dim), "service=" + service, 18),
    alignLabelValue(colorize("STATUS", stateColor.dim), "status=" + String(status), 18),
    alignLabelValue(colorize("TIME", stateColor.dim), "t=" + new Date(s.capturedAtMs).toISOString(), 18),
    colorize("last_error=" + (s.health.ok ? "—" : sanitizeError(s.health.error)), s.health.ok ? stateColor.dim : stateColor.err),
    "",
    progressRow("HEALTH LOAD", s.health.ok ? 0.01 : 1, s.health.ok ? "1%" : "blocked", innerWidth),
    progressRow("CACHE / HISTORY", cap > 0 ? Math.min(historyCount / cap, 1) : 0, "count=" + String(historyCount) + " cap=" + String(cap), innerWidth),
  ];
  if (s.paused === true) rows.unshift(colorize("[PAUSED]  polling suspended  (press 'p' to resume)", stateColor.warn));
  return rows.map((line) => clip(line, innerWidth));
}

function renderRuntimePanel(s: Snapshot, innerWidth: number): string[] {
  const hasSignal = s.latest.ok && s.latest.data?.signal != null;
  const rows: string[] = [];
  rows.push(hasSignal ? colorize("✓ LIVE ROADSHOW SIGNAL", stateColor.ok) : colorize("✓ NO ACTIVE WORKLOAD", stateColor.ok));
  rows.push(colorize(hasSignal ? "latest signal fields below" : "roadshow signal will appear here", stateColor.dim));
  rows.push("");
  rows.push(...renderLatestContent(s, innerWidth));
  rows.push("");
  rows.push(colorize("WS · DEBUG_SNAPSHOT", stateColor.dim));
  rows.push(...renderWsContent(s.ws));
  return rows.map((line) => clip(line, innerWidth));
}

function renderOpcModelPanel(s: Snapshot, innerWidth: number): string[] {
  const rows: string[] = [
    alignLabelValue(colorize("OPC LINK", stateColor.dim), "n/a", 18),
    alignLabelValue(colorize("GPU", stateColor.dim), "n/a", 18),
    alignLabelValue(colorize("DOCKER", stateColor.dim), "n/a", 18),
    alignLabelValue(colorize("MODEL PATH", stateColor.dim), MODEL_ROOT_LABEL, 18),
    alignLabelValue(colorize("MANIFEST", stateColor.dim), "pending", 18),
    colorize("throughput  " + "━".repeat(24), panelColor.latency),
    "",
    colorize("ROADSHOW HISTORY", stateColor.dim),
    ...renderHistoryContent(s, innerWidth),
    "",
    colorize("LATENCY", stateColor.dim),
    ...renderLatencyContent(s, innerWidth),
  ];
  return rows.map((line) => clip(line, innerWidth));
}

function renderGlobalDeckPanels(g: GlobalObservationFrame, width: number): string[] {
  return [
    ...buildDeckPanel("01", "overview", "global vitals", renderGlobalOverviewPanel(g, width - 2), width, true),
    ...buildDeckPanel("02", "voice pipeline", "live chain", renderGlobalVoicePanel(g, width - 2), width, false),
    ...buildDeckPanel("03", "opc / models", "deployment", renderGlobalOpcPanel(g, width - 2), width, false),
    ...buildDeckPanel("04", "latency", "remote to local", renderGlobalLatencyPanel(g, width - 2), width, false),
    ...buildDeckPanel("05", "evidence / safety", "read only", renderGlobalEvidenceSafetyPanel(g, width - 2), width, false),
  ];
}

function renderGlobalOverviewPanel(g: GlobalObservationFrame, innerWidth: number): string[] {
  return [
    alignLabelValue(colorize("PROFILE", stateColor.dim), g.profile, 18),
    alignLabelValue(colorize("TARGET", stateColor.dim), g.target, 18),
    alignLabelValue(colorize("LABEL", stateColor.dim), g.label, 18),
    alignLabelValue(colorize("RUNTIME", stateColor.dim), `${g.runtime.status} ${g.runtime.service}`, 18),
    alignLabelValue(colorize("ACTIVE WP", stateColor.dim), g.projectWp.activeId, 18),
    alignLabelValue(colorize("WP STATUS", stateColor.dim), g.projectWp.status, 18),
    alignLabelValue(colorize("EVIDENCE", stateColor.dim), `${g.evidence.freshness} ${g.evidence.latestSource}`, 18),
    progressRow("REMOTE LATENCY", latencyCardRatio(g), latencyCardValue(g), innerWidth),
  ].map((line) => clip(line, innerWidth));
}

function renderGlobalVoicePanel(g: GlobalObservationFrame, innerWidth: number): string[] {
  return [
    alignLabelValue(colorize("ASR", stateColor.dim), statusLabel(g.voicePipeline.asr), 18),
    alignLabelValue(colorize("TTS", stateColor.dim), statusLabel(g.voicePipeline.tts), 18),
    alignLabelValue(colorize("GEMMA", stateColor.dim), statusLabel(g.voicePipeline.gemma), 18),
    alignLabelValue(colorize("TTFA", stateColor.dim), g.voicePipeline.ttfaBand, 18),
    "",
    colorize("CURRENT FOCUS", stateColor.dim),
    g.voicePipeline.currentFocus,
    "",
    colorize("bounded evidence only", stateColor.dim),
  ].map((line) => clip(line, innerWidth));
}

function renderGlobalOpcPanel(g: GlobalObservationFrame, innerWidth: number): string[] {
  const rows: string[] = [
    alignLabelValue(colorize("OPC HOST", stateColor.dim), g.opcGpu.host, 18),
    alignLabelValue(colorize("GPU", stateColor.dim), `${g.opcGpu.status} ${g.opcGpu.summary}`, 18),
    "",
    colorize("MODELS", stateColor.dim),
  ];
  for (const model of g.models) {
    rows.push(clip(`${model.status}  ${model.name}  ${model.size}`, innerWidth));
    rows.push(clip(`path=${model.path}`, innerWidth));
    rows.push(clip(`placement=${model.placement}`, innerWidth));
  }
  rows.push("", colorize("TUNNELS", stateColor.dim));
  for (const tunnel of g.tunnels) {
    rows.push(clip(`${tunnel.status}  tunnel=${tunnel.name}  endpoint=${tunnel.endpoint}`, innerWidth));
    rows.push(clip(`note=${tunnel.note}`, innerWidth));
  }
  return rows.map((line) => clip(line, innerWidth));
}

function renderGlobalLatencyPanel(g: GlobalObservationFrame, innerWidth: number): string[] {
  const rows = [colorize("REMOTE-LOCAL LATENCY MATRIX", stateColor.dim)];
  for (const row of g.latencyMatrix) {
    rows.push(formatLatencyMatrixRow(row, innerWidth));
  }
  return rows.map((line) => clip(line, innerWidth));
}

function renderGlobalEvidenceSafetyPanel(g: GlobalObservationFrame, innerWidth: number): string[] {
  const rows: string[] = [
    colorize("EVIDENCE SOURCES", stateColor.dim),
    ...g.evidence.sources.map((src) => `source=${src}`),
    ...g.evidence.notes.map((note) => `note=${note}`),
    "",
    colorize("SAFETY", stateColor.dim),
    `read_only=${String(g.safety.readOnly)} no_runtime_smoke=${String(g.safety.noRuntimeSmoke)}`,
    `no recognize/synthesize=${String(g.safety.noRecognizeOrSynthesize)}`,
    `no_env_or_secrets=${String(g.safety.noEnvOrSecrets)}`,
    `Walla WEM unread=${String(g.safety.wallaWemUntouched)}`,
    ...g.safety.summary,
  ];
  return rows.map((line) => clip(line, innerWidth));
}

function renderSafetyPanel(): string[] {
  return [
    colorize("✓ READ ONLY", stateColor.ok),
    colorize("no POST · no inject · no mutation", stateColor.dim),
    "",
    alignLabelValue(colorize("HTTP", stateColor.dim), "GET only", 18),
    alignLabelValue(colorize("WS OUTBOUND", stateColor.dim), "debug_snapshot only", 18),
    alignLabelValue(colorize("SECRETS", stateColor.dim), "redacted", 18),
    alignLabelValue(colorize("LICENSE", stateColor.dim), "review required before release", 18),
    "",
    colorize("all read-only", stateColor.dim),
    colorize("no mutation hotkey", stateColor.dim),
  ];
}

function renderFlightDeckFooter(s: Snapshot, width: number): string {
  const jump = s.global != null ? "1-5 jump" : "1-4 jump";
  const left = [colorize("FOOTER", stateColor.dim), "TAB navigate", jump, colorize("r refresh", hotkeyColor.r), colorize("h help", hotkeyColor.h), colorize("p pause", hotkeyColor.p), colorize("q quit", hotkeyColor.q), "Ctrl+C quit"].join("   ");
  const right = (s.paused === true ? "paused" : "synced just now") + " • 2s cadence";
  if (cellWidth(left) + cellWidth(right) + 3 >= width) return clip(left, width);
  return left + " ".repeat(width - cellWidth(left) - cellWidth(right)) + colorize(right, stateColor.dim);
}

function formatLatencyMatrixRow(row: LatencyMatrixRow, innerWidth: number): string {
  const parts = [
    row.label,
    `status=${row.status}`,
    `tcp=${formatMs(row.tcpConnectMs)}`,
    `http=${formatMs(row.httpHealthMs)}`,
    `ws=${formatMs(row.wsRttMs)}`,
    `ssh=${formatMs(row.sshProbeMs)}`,
    `p50=${formatMs(row.p50)}`,
    `p95=${formatMs(row.p95)}`,
    `max=${formatMs(row.max)}`,
    `err=${row.errorClass ?? "-"}`,
  ];
  return clip(parts.join("  "), innerWidth);
}

function formatMs(ms: number | null): string {
  return ms == null ? "-" : `${ms}ms`;
}

function statusLabel(status: ProbeStatus): string {
  const text = status.toUpperCase();
  const color = status === "ok" ? stateColor.ok : status === "down" ? stateColor.err : status === "degraded" ? stateColor.warn : stateColor.dim;
  return colorize(text, color);
}

function statusRatio(status: ProbeStatus): number {
  if (status === "ok") return 1;
  if (status === "degraded") return 0.55;
  if (status === "down") return 0.05;
  return 0.2;
}

function worstStatus(statuses: readonly ProbeStatus[]): ProbeStatus {
  if (statuses.includes("down")) return "down";
  if (statuses.includes("degraded")) return "degraded";
  if (statuses.includes("unknown")) return "unknown";
  if (statuses.includes("unconfigured")) return "unconfigured";
  return "ok";
}

function latencyCardValue(g: GlobalObservationFrame): string {
  const row = g.latencyMatrix.find((r) => r.id === "win_himo_opc_gemma") ?? g.latencyMatrix.find((r) => r.p50 != null);
  if (row == null || row.p50 == null) return "N/A";
  return `${row.p50}ms p50`;
}

function latencyCardRatio(g: GlobalObservationFrame): number {
  const row = g.latencyMatrix.find((r) => r.id === "win_himo_opc_gemma") ?? g.latencyMatrix.find((r) => r.p50 != null);
  if (row == null || row.p50 == null) return 0;
  return Math.max(0.05, 1 - Math.min(row.p50, CURRENT_LATENCY_VISUAL_MAX_MS) / CURRENT_LATENCY_VISUAL_MAX_MS);
}

function runtimeStatusValue(s: Snapshot): string {
  if (!s.health.ok) return "DOWN";
  return "OK / " + targetPort(s.target);
}

function targetPort(target: string): string {
  try { return new URL(target).port || "http"; } catch { const match = target.match(/:(\d+)(?:\/|$)/); return match?.[1] ?? "n/a"; }
}

function targetShort(target: string): string {
  try { const u = new URL(target); return u.hostname + (u.port ? ":" + u.port : ""); } catch { return target; }
}

function formatClock(ms: number): string {
  return new Date(ms).toISOString().slice(11, 19);
}

function gaugeLine(ratio: number, color: string): string {
  return colorize(gauge(Math.max(0, Math.min(ratio, 1)), { width: 12 }), color);
}

function progressRow(label: string, ratio: number, value: string, innerWidth: number): string {
  const safeRatio = Math.max(0, Math.min(ratio, 1));
  const bar = colorize("─".repeat(Math.max(8, Math.min(28, innerWidth - 28))), safeRatio > 0.8 ? stateColor.warn : stateColor.ok);
  return clip(colorize(label, stateColor.dim) + "  " + bar + "  " + value, innerWidth);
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
  borderColor: string = panelColor.border,
): string[] {
  const out: string[] = [];
  out.push(boxTop(title, width, titleColor, borderColor));
  for (const line of content) {
    out.push(boxLine(line, width, borderColor));
  }
  if (minRows != null && content.length < minRows) {
    for (let i = content.length; i < minRows; i++) {
      out.push(boxEmpty(width, borderColor));
    }
  }
  out.push(boxBottom(width, borderColor));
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
