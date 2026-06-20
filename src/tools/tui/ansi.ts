/**
 * himo-tui Phase 1 + Phase 4A-i — zero-dependency ANSI helpers.
 *
 * Only side-effect-free string utilities live here. Nothing in this module
 * writes to stdout / stderr or touches the filesystem / network.
 *
 * Phase 4A-i (per DEC-077): width-aware utilities (`cellWidth`, `clip`,
 * `padRightByCellWidth`, `padLeftByCellWidth`, `alignLabelValue`) treat
 * common East-Asian Wide / Fullwidth code points as 2 cells, ASCII +
 * common BMP printable as 1 cell, and ANSI CSI escape sequences plus
 * ASCII control characters as 0 cells. Limitations:
 *   - The wide-range table is intentionally conservative (no full Unicode
 *     EastAsianWidth database) to stay zero-dep; uncommon scripts default
 *     to width 1, which is consistent with most terminal emulators.
 *   - Emoji ZWJ sequences may overcount because each base emoji
 *     code point is counted as 2 cells while ZWJ (U+200D) and
 *     Variation Selector-16 (U+FE0F) are 0. A multi-codepoint family
 *     ZWJ sequence may therefore report a larger width than a font
 *     actually renders. Acceptable for himo-tui's read-only
 *     diagnostic output, where emoji are not expected to appear in
 *     normal endpoint payloads.
 *   - Skin-tone modifiers (U+1F3FB..U+1F3FF) are conservatively width
 *     2; since they almost always follow a base emoji, an emoji +
 *     modifier pair reports width 4. Same trade-off as ZWJ above.
 */

const ESC = "\x1b[";

// CSI sequence: ESC [ params* finalByte; finalByte ∈ 0x40..0x7E per ECMA-48 §5.4.
// eslint-disable-next-line no-control-regex
const ANSI_CSI_RE = /\x1b\[[0-9;:?]*[\x40-\x7e]/g;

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
  const forced = process.env.FORCE_COLOR;
  if (forced != null && forced !== "" && forced !== "0" && forced.toLowerCase() !== "false") {
    return true;
  }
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
 * Return the integer display cell width of a single code point.
 *
 * - ASCII / C0 control (0x00..0x1F) and DEL (0x7F): 0
 * - Zero-width Joiner (U+200D) / Variation Selector-16 (U+FE0F): 0
 * - Common East-Asian Wide / Fullwidth / CJK / Hangul / common emoji: 2
 * - Anything else printable: 1
 *
 * Conservative subset of Unicode EastAsianWidth; NOT a complete
 * implementation — see module comment for limitations.
 */
function codePointCellWidth(cp: number): number {
  if (cp < 0x20 || cp === 0x7f) return 0;
  if (cp === 0x200d || cp === 0xfe0f) return 0;
  if (
    (cp >= 0x1100 && cp <= 0x115f) || // Hangul Jamo
    (cp >= 0x2e80 && cp <= 0x303e) || // CJK Radicals, Kangxi, Ideographic Description, CJK Symbols & Punctuation
    (cp >= 0x3041 && cp <= 0x33ff) || // Hiragana, Katakana, Bopomofo, Hangul Compatibility Jamo, …
    (cp >= 0x3400 && cp <= 0x4dbf) || // CJK Unified Ideographs Extension A
    (cp >= 0x4e00 && cp <= 0x9fff) || // CJK Unified Ideographs
    (cp >= 0xa000 && cp <= 0xa4cf) || // Yi Syllables
    (cp >= 0xac00 && cp <= 0xd7a3) || // Hangul Syllables
    (cp >= 0xf900 && cp <= 0xfaff) || // CJK Compatibility Ideographs
    (cp >= 0xfe30 && cp <= 0xfe4f) || // CJK Compatibility Forms
    (cp >= 0xff00 && cp <= 0xff60) || // Fullwidth Forms (U+FF61..U+FF9F is halfwidth Katakana → width 1)
    (cp >= 0xffe0 && cp <= 0xffe6) || // Fullwidth Signs
    (cp >= 0x1f300 && cp <= 0x1f64f) || // Misc Symbols & Pictographs + Emoticons
    (cp >= 0x1f680 && cp <= 0x1f6ff) || // Transport & Map Symbols
    (cp >= 0x1f900 && cp <= 0x1f9ff) || // Supplemental Symbols & Pictographs
    (cp >= 0x1fa70 && cp <= 0x1faff) || // Symbols & Pictographs Extended-A
    (cp >= 0x20000 && cp <= 0x2fffd) || // CJK Extensions B–F
    (cp >= 0x30000 && cp <= 0x3fffd) // CJK Extension G
  ) {
    return 2;
  }
  return 1;
}

/**
 * Strip ANSI CSI escape sequences from a string. Used internally by
 * `cellWidth`; also exported so callers that need a plain-text snapshot
 * of a colored line (e.g. for non-TTY logs) can reuse it.
 */
export function stripAnsi(s: string): string {
  return s.replace(ANSI_CSI_RE, "");
}

/**
 * Compute the display cell width of a string. ANSI CSI sequences and
 * control bytes are counted as 0; common East-Asian Wide / Fullwidth
 * code points are counted as 2; everything else printable is 1.
 *
 * Iterates by Unicode code point (not UTF-16 code unit), so surrogate
 * pairs are counted once.
 */
export function cellWidth(s: string): number {
  if (s.length === 0) return 0;
  const plain = stripAnsi(s);
  let w = 0;
  for (const ch of plain) {
    const cp = ch.codePointAt(0);
    if (cp == null) continue;
    w += codePointCellWidth(cp);
  }
  return w;
}

/**
 * Internal token-wise iterator splitting `s` into ANSI sequences (kept
 * verbatim, width 0) and individual code points (width per
 * `codePointCellWidth`). Used by `clip` so truncation never cuts an
 * ANSI sequence in the middle and never produces a half surrogate pair.
 */
type ClipToken =
  | { kind: "ansi"; text: string }
  | { kind: "char"; text: string; width: number };

function* iterateTokens(s: string): IterableIterator<ClipToken> {
  let i = 0;
  while (i < s.length) {
    if (s.charCodeAt(i) === 0x1b && s.charCodeAt(i + 1) === 0x5b) {
      let j = i + 2;
      while (j < s.length) {
        const c = s.charCodeAt(j);
        j++;
        if (c >= 0x40 && c <= 0x7e) break;
      }
      yield { kind: "ansi", text: s.slice(i, j) };
      i = j;
      continue;
    }
    const cp = s.codePointAt(i);
    if (cp == null) {
      i += 1;
      continue;
    }
    const ch = String.fromCodePoint(cp);
    yield { kind: "char", text: ch, width: codePointCellWidth(cp) };
    i += ch.length;
  }
}

/**
 * Render a single-line panel header within an outer width budget.
 * Output shape: `── HEADER ──────────`.
 *
 * Uses `cellWidth` so a future CJK panel label would still align.
 */
export function panelHeader(label: string, width: number): string {
  const padded = ` ${label.toUpperCase()} `;
  const prefix = "──";
  const paddedW = cellWidth(padded);
  const prefixW = cellWidth(prefix);
  if (paddedW + prefixW + 2 > width) {
    return `${prefix}${padded}`;
  }
  const dashes = width - paddedW - prefixW;
  return `${prefix}${padded}${"─".repeat(Math.max(0, dashes))}`;
}

/**
 * Truncate a single-line string to a maximum display cell width,
 * appending `…` (one cell) when truncation happened. Tokenises so:
 *   - ANSI CSI escape sequences are preserved verbatim, never cut in
 *     the middle, and an ANSI reset (`ESC[0m`) is appended after the
 *     ellipsis when any colour was emitted (so colour does not bleed
 *     into the next rendered line).
 *   - Multi-byte code points (CJK, surrogate pairs) are never split.
 *   - The returned string's `cellWidth` is guaranteed to be ≤ `max`.
 */
export function clip(s: string, max: number): string {
  if (max <= 0) return "";
  if (cellWidth(s) <= max) return s;
  if (max === 1) return "…";

  const target = max - 1;
  let out = "";
  let cur = 0;
  let hasAnsi = false;
  for (const tok of iterateTokens(s)) {
    if (tok.kind === "ansi") {
      out += tok.text;
      hasAnsi = true;
      continue;
    }
    if (cur + tok.width > target) break;
    out += tok.text;
    cur += tok.width;
  }
  out += "…";
  if (hasAnsi) out += ansi.reset;
  return out;
}

/**
 * Right-pad `s` with ASCII spaces so its display width reaches
 * `width`. If `cellWidth(s) >= width`, returns `s` unchanged (no
 * truncation — pair with `clip` when an upper bound is required).
 */
export function padRightByCellWidth(s: string, width: number): string {
  const w = cellWidth(s);
  if (w >= width) return s;
  return s + " ".repeat(width - w);
}

/**
 * Left-pad `s` with ASCII spaces so its display width reaches
 * `width`. If `cellWidth(s) >= width`, returns `s` unchanged.
 */
export function padLeftByCellWidth(s: string, width: number): string {
  const w = cellWidth(s);
  if (w >= width) return s;
  return " ".repeat(width - w) + s;
}

/**
 * Right-pad `label` to `labelWidth` cells, then append a single ASCII
 * space and `value`. Used by render.ts so mixed CJK + ASCII labels
 * keep stable columnar layout regardless of how many bytes each label
 * happens to encode to.
 */
export function alignLabelValue(
  label: string,
  value: string,
  labelWidth: number,
): string {
  return `${padRightByCellWidth(label, labelWidth)} ${value}`;
}

// ─── Phase 4A-v: 256-color palette + box drawing + 2-col joiner ────────
//
// These helpers extend the Phase 4A-i width-aware foundation with the
// utilities required by the boxed + multi-color + adaptive 2-column
// layout. Pure ANSI; zero new dependency. All helpers degrade gracefully
// when `supportsColor()` is false (NO_COLOR env, non-TTY, or
// CliArgs.noColor → NO_COLOR=1 set in index.ts:main) — colorize returns
// the input verbatim so the visual structure (box characters + plain
// content) is still legible in pipe / tee / CI captures.

/** xterm-256 foreground escape. `n` must be 0..255. */
export function color256(n: number): string {
  return `${ESC}38;5;${n}m`;
}

/** Phase 4A-v — per-panel theme colors (xterm-256). Chosen for
 * distinguishability on dark backgrounds; 16-color-only terminals fall
 * back to the nearest base color via the terminal's own approximation. */
export const panelColor = {
  topbar: color256(51),    // bright cyan — identity / connectivity
  health: color256(76),    // lime — alive / connected
  latest: color256(220),   // gold — freshest signal
  history: color256(75),   // sky blue — past trail
  ws: color256(171),       // orchid — debug side-channel
  latency: color256(141),  // lavender — performance metrics
  footer: color256(245),   // dim white
  border: color256(238),   // very dim — box outline (deliberately quiet)
} as const;

/** Phase 4A-v — semantic value-state colors (xterm-256). */
export const stateColor = {
  ok: color256(76),        // lime
  warn: color256(220),     // gold
  err: color256(203),      // rose red
  dim: color256(243),      // dim gray
  accent: color256(171),   // orchid
} as const;

/** Phase 4A-v — hotkey identity colors (footer). */
export const hotkeyColor = {
  q: color256(203),        // red — quit
  r: color256(76),         // green — refresh
  h: color256(220),        // yellow — help
  p: color256(171),        // orchid — pause
} as const;

/** Phase 4A-v — flight-deck square-corner box drawing glyphs. */
export const roundedBox = {
  hLine: "─",
  vLine: "│",
  topLeft: "┌",
  topRight: "┐",
  bottomLeft: "└",
  bottomRight: "┘",
} as const;

/** Phase 4A-v — render a flight-deck square-box top edge with an embedded
 *   `[ TITLE ]` tag.
 *
 * Title is uppercased so the existing 7-panel-order substring tests
 * (which look for `"TOPBAR"`, `"RUNTIME HEALTH"`, etc.) still hit on the
 * boxed layout. `titleColor` styles the `[ TITLE ]` bracket region;
 * `borderColor` styles the corners + dashes. `width` is the TOTAL cell
 * width of the line (including the two corners).
 *
 * When `width < 4 + cellWidth([ TITLE ])` the title is dropped and the
 * top edge degrades to a plain `┌───┐` of `width` cells.
 */
export function boxTop(
  title: string,
  width: number,
  titleColor: string = "",
  borderColor: string = "",
): string {
  if (width < 2) return "";
  const tag = `[ ${title.toUpperCase()} ]`;
  const tagW = cellWidth(tag);
  // ┌─[ TITLE ]──...──┐ → 2 corners + 1 leading dash + tag + N trailing dashes
  const fixed = 2 + 1 + tagW;
  if (width < fixed + 1) {
    // no room for title; emit unlabeled top edge
    return (
      colorize(roundedBox.topLeft, borderColor) +
      colorize(roundedBox.hLine.repeat(Math.max(0, width - 2)), borderColor) +
      colorize(roundedBox.topRight, borderColor)
    );
  }
  const suffix = width - fixed;
  return (
    colorize(`${roundedBox.topLeft}${roundedBox.hLine}`, borderColor) +
    colorize(tag, titleColor) +
    colorize(`${roundedBox.hLine.repeat(suffix)}${roundedBox.topRight}`, borderColor)
  );
}

/** Phase 4A-v — render a single content line inside the square box.
 *
 * `content` may carry ANSI codes (e.g. colored values); padding uses the
 * Phase 4A-i `cellWidth`-aware helpers so visible alignment is correct
 * regardless of escape-byte count. An explicit `ansi.reset` is emitted
 * before the right border WHEN the padded content contained any ANSI
 * sequence — this prevents color from bleeding into the right `│` or
 * (when zipColumns runs) into the inter-panel gap.
 */
export function boxLine(
  content: string,
  width: number,
  borderColor: string = "",
): string {
  if (width < 2) return "";
  const inner = width - 2;
  if (inner <= 0) {
    return (
      colorize(roundedBox.vLine, borderColor) +
      colorize(roundedBox.vLine, borderColor)
    );
  }
  const clipped = clip(content, inner);
  const padded = padRightByCellWidth(clipped, inner);
  const needsReset = padded.includes("\x1b[");
  return (
    colorize(roundedBox.vLine, borderColor) +
    padded +
    (needsReset ? ansi.reset : "") +
    colorize(roundedBox.vLine, borderColor)
  );
}

/** Phase 4A-v — render a flight-deck square-box bottom edge of `width` cells. */
export function boxBottom(width: number, borderColor: string = ""): string {
  if (width < 2) return "";
  return (
    colorize(roundedBox.bottomLeft, borderColor) +
    colorize(roundedBox.hLine.repeat(Math.max(0, width - 2)), borderColor) +
    colorize(roundedBox.bottomRight, borderColor)
  );
}

/** Phase 4A-v — produce a `width`-cell empty content line inside the
 * box (no content, just left/right borders + interior spaces). Used to
 * vertically align side-by-side panels with different row counts. */
export function boxEmpty(width: number, borderColor: string = ""): string {
  return boxLine("", width, borderColor);
}

/** Phase 4A-v — combine two side-by-side panels' line arrays into a
 * single line array. Each output line is
 *   `left[i] (padded to leftWidth) + gap + right[i] (verbatim)`.
 *
 * If one array is shorter, the missing rows are filled with empty
 * cell-padded strings on that side so the columns stay aligned. The
 * Phase 4A-v `boxLine` helper always emits an explicit `ansi.reset`
 * before the right border when ANSI is present, so the gap cannot
 * inherit a stray color from the previous line. */
export function zipColumns(
  left: ReadonlyArray<string>,
  right: ReadonlyArray<string>,
  leftWidth: number,
  gap: string = "  ",
): string[] {
  const rows = Math.max(left.length, right.length);
  const out: string[] = [];
  for (let i = 0; i < rows; i++) {
    const l = padRightByCellWidth(left[i] ?? "", leftWidth);
    const r = right[i] ?? "";
    out.push(`${l}${gap}${r}`);
  }
  return out;
}
