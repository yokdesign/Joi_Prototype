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
  type RoadshowSignal,
  type Snapshot,
} from "./types.js";
import { ansi, clip, colorize, panelHeader, termWidth } from "./ansi.js";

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
  lines.push(renderHealth(snapshot));

  lines.push(panelHeader("roadshow latest", width));
  lines.push(...renderLatest(snapshot, width));

  lines.push(panelHeader("roadshow history", width));
  lines.push(...renderHistory(snapshot, width));

  lines.push(panelHeader("latency", width));
  lines.push(renderLatency(snapshot));

  lines.push(panelHeader("footer", width));
  lines.push(renderFooter());

  return lines.join("\n");
}

function renderTopBar(s: Snapshot, width: number): string[] {
  const tsIso = new Date(s.capturedAtMs).toISOString();
  const rows: Array<[string, string]> = [
    ["target", s.target],
    ["label", s.label],
    ["source", s.source],
    ["t", tsIso],
  ];
  return rows.map(([k, v]) => clip(`  ${k}=${v}`, width));
}

function renderHealth(s: Snapshot): string {
  if (!s.health.ok || s.health.data == null) {
    return colorize(
      `  unreachable · ${s.health.error ?? "no response"} (status=${
        s.health.status ?? "n/a"
      })`,
      ansi.fg.yellow,
    );
  }
  const h = s.health.data;
  const ok = h.ok === true;
  const okLabel = ok
    ? colorize("ok", ansi.fg.green)
    : colorize("not-ok", ansi.fg.yellow);
  const service = String(h.service ?? "unknown");
  return `  ok=${okLabel}  service=${service}`;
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
    lines.push(clip(`  ${key.padEnd(16)} ${maybeRedact(key, value)}`, width));
  }
  for (const k of Object.keys(sig)) {
    if (!RENDERED_SIGNAL_KEYS.includes(k) && REDACT_KEYS.has(k)) {
      lines.push(clip(`  ${k.padEnd(16)} [REDACTED]`, width));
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

function renderLatency(s: Snapshot): string {
  const parts = [
    `last=${s.latencyLastMs}ms`,
    `health=${s.health.latencyMs}ms`,
    `latest=${s.latest.latencyMs}ms`,
    `history=${s.history.latencyMs}ms`,
  ];
  return `  ${parts.join("  ")}`;
}

function renderFooter(): string {
  return colorize(
    "  [q] quit (Phase 2)  [r] refresh (Phase 2)  [h] help (Phase 2)  · all read-only",
    ansi.dim,
  );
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
