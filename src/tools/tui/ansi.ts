/**
 * himo-tui Phase 1 — zero-dependency ANSI helpers.
 *
 * Only side-effect-free string utilities live here. Nothing in this module
 * writes to stdout / stderr or touches the filesystem / network. All width
 * calculations treat each code point as one cell — full East-Asian width
 * handling is deliberately deferred to Phase 4 (alongside the dependency
 * introduction DEC), per DEC-075 §Lifecycle.
 */

const ESC = "\x1b[";

export const ansi = {
  reset: `${ESC}0m`,
  bold: `${ESC}1m`,
  dim: `${ESC}2m`,
  fg: {
    red: `${ESC}31m`,
    green: `${ESC}32m`,
    yellow: `${ESC}33m`,
    blue: `${ESC}34m`,
    magenta: `${ESC}35m`,
    cyan: `${ESC}36m`,
    gray: `${ESC}90m`,
  },
} as const;

export function supportsColor(): boolean {
  if (process.env.NO_COLOR != null) return false;
  const isTty = Boolean((process.stdout as { isTTY?: boolean }).isTTY);
  return isTty;
}

export function colorize(text: string, code: string): string {
  if (!supportsColor()) return text;
  return `${code}${text}${ansi.reset}`;
}

export function termWidth(min = 60, max = 200): number {
  const cols = (process.stdout as { columns?: number }).columns;
  if (cols == null || !Number.isFinite(cols)) return min;
  return Math.max(min, Math.min(max, cols));
}

export const box = {
  hLine: "─",
  vLine: "│",
  topLeft: "┌",
  topRight: "┐",
  bottomLeft: "└",
  bottomRight: "┘",
} as const;

export function hr(width: number, ch: string = box.hLine): string {
  return ch.repeat(Math.max(0, width));
}

/**
 * Render a single-line panel header within an outer width budget.
 * Output shape: `── HEADER ──────────`.
 */
export function panelHeader(label: string, width: number): string {
  const padded = ` ${label.toUpperCase()} `;
  const prefix = "──";
  if (padded.length + prefix.length + 2 > width) {
    return `${prefix}${padded}`;
  }
  const dashes = width - padded.length - prefix.length;
  return `${prefix}${padded}${"─".repeat(Math.max(0, dashes))}`;
}

/**
 * Truncate a single-line string to a max display width, appending `…` when
 * truncation happened. Each code point is treated as one cell (see module
 * comment).
 */
export function clip(s: string, max: number): string {
  if (max <= 0) return "";
  if (s.length <= max) return s;
  if (max === 1) return "…";
  return `${s.slice(0, max - 1)}…`;
}
