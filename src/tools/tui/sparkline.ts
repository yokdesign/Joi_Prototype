/**
 * himo-tui Phase 4A-iii + Phase 4A-vi — zero-dependency unicode
 * sparkline + gauge helpers (per DEC-077 §Phase 4A blueprint).
 *
 * Pure functions, no I/O, no timers, no network. All helpers produce
 * single-line strings whose visible cell width is bounded by their
 * `width` option (see `cellWidth` in `./ansi.ts`).
 *
 * Glyph budgets:
 *   - sparkline: U+2581..U+2588 (▁▂▃▄▅▆▇█), East-Asian "Neutral" /
 *     Narrow → 1 cell per glyph.
 *   - gauge fill: U+2588 (█), width 1.
 *   - gauge empty: U+2591 (░), width 1.
 *
 * Phase 4A-vi additions:
 *   - `coloredSparkline(values, opts)` — same shape as `sparkline()`
 *     but each glyph carries an ANSI 256-color escape chosen by a
 *     per-sample band function (default: absolute-ms latency bands,
 *     <50ms green / 50-500ms yellow / >500ms red). Color escapes
 *     coalesce across consecutive same-color runs, so the output is
 *     compact (one CSI per band transition, not per glyph).
 *   - `latencyBandColor(sample)` — exported BandFn that maps an
 *     absolute-ms sample to one of `stateColor.ok / warn / err`.
 *     Aligned with `render.ts::latencyColor` so the per-bar color
 *     agrees with the `last=Xms` value color on the same line.
 *   - Read-only invariant: `stripAnsi(coloredSparkline(v, o)) ===
 *     sparkline(v, o)` for every (v, o) — guaranteed by reusing the
 *     identical filter / window / normalisation / glyph-pick logic
 *     and only adding pure ANSI CSI bytes around runs of glyphs.
 *   - NO_COLOR / non-TTY / `--no-color` (via `index.ts:main` setting
 *     `process.env.NO_COLOR='1'`): `coloredSparkline` becomes a pass-
 *     through that emits zero ANSI bytes, equal to `sparkline()`.
 *
 * Non-claims:
 *   - NOT a charting library; one-line low-fi visual cue only.
 *   - NaN / Infinity inputs are filtered (sparkline) or clamped to 0
 *     (gauge), never rendered as a numeric glyph.
 *   - sparkline output is purely informational; identical inputs ALWAYS
 *     produce identical output (deterministic per (values, opts)).
 */

import { ansi, stateColor, supportsColor } from "./ansi.js";

const SPARK_CHARS = [
  "\u2581", // ▁ lower one eighth block
  "\u2582", // ▂
  "\u2583", // ▃
  "\u2584", // ▄
  "\u2585", // ▅
  "\u2586", // ▆
  "\u2587", // ▇
  "\u2588", // █ full block
] as const;

/** Default character displayed when all sample values are equal (no
 * variance to map onto the 8-level glyph axis). Picked as the lower-mid
 * level so a flat line is visually distinguishable from a true minimum. */
const SPARK_FLAT_CHAR = SPARK_CHARS[3]; // ▄

export interface SparklineOptions {
  /** Maximum output width in cells. If `values.length > width`, only
   * the last `width` finite values are rendered (tail-biased — most
   * recent samples win). Default: 24. */
  width?: number;
  /** Force a minimum reference value for normalisation. When omitted,
   * derived from the filtered samples. */
  min?: number;
  /** Force a maximum reference value for normalisation. When omitted,
   * derived from the filtered samples. */
  max?: number;
  /** Returned for empty / all-invalid input. Default: "n/a". */
  empty?: string;
}

/**
 * Render an array of numbers as a unicode sparkline string.
 *
 * Filtering: NaN / +Infinity / -Infinity are dropped. After filtering,
 * an empty input yields `opts.empty` (default `"n/a"`).
 *
 * Width: if more than `width` (default 24) finite values remain, only
 * the LAST `width` are rendered, so the sparkline acts as a tail view
 * of the most recent samples.
 *
 * Normalisation: when `opts.min` / `opts.max` are omitted, the helper
 * uses `Math.min` / `Math.max` over the trimmed window. When `max ===
 * min` (all values equal), the helper returns `SPARK_FLAT_CHAR`
 * repeated for each rendered sample — a stable, level-4 glyph that is
 * easy to distinguish from a true low.
 */
export function sparkline(
  values: ReadonlyArray<number>,
  opts: SparklineOptions = {},
): string {
  const width = Number.isFinite(opts.width) && opts.width! > 0 ? opts.width! : 24;
  const empty = opts.empty ?? "n/a";

  const finite: number[] = [];
  for (const v of values) {
    if (typeof v === "number" && Number.isFinite(v)) finite.push(v);
  }
  if (finite.length === 0) return empty;

  const trimmed = finite.length > width ? finite.slice(finite.length - width) : finite;

  const derivedMin = Math.min(...trimmed);
  const derivedMax = Math.max(...trimmed);
  const min = Number.isFinite(opts.min) ? (opts.min as number) : derivedMin;
  const max = Number.isFinite(opts.max) ? (opts.max as number) : derivedMax;

  if (max === min) {
    return SPARK_FLAT_CHAR.repeat(trimmed.length);
  }

  const range = max - min;
  let out = "";
  for (const v of trimmed) {
    // Clamp to [min, max] then map to bucket index in [0, 7].
    const clamped = Math.max(min, Math.min(max, v));
    const norm = (clamped - min) / range;
    const idx = Math.min(SPARK_CHARS.length - 1, Math.floor(norm * SPARK_CHARS.length));
    out += SPARK_CHARS[idx];
  }
  return out;
}

// ─── Phase 4A-vi: coloredSparkline + latency band ────────────────────

/** Phase 4A-vi — absolute-ms latency band thresholds. Aligned with
 * `render.ts::latencyColor` so the per-bar color in `coloredSparkline`
 * agrees with the `last=Xms` value color on the same LATENCY row. */
const LATENCY_GREEN_MAX_MS = 50;
const LATENCY_YELLOW_MAX_MS = 500;

/** Phase 4A-vi — per-sample color resolver. Returning `""` skips
 * coloring for that bar (the glyph is emitted plain). NaN / Infinity
 * samples are NEVER passed to a BandFn — they are filtered out by the
 * sparkline pipeline first. */
export type BandFn = (sample: number) => string;

/** Phase 4A-vi — default BandFn used by `coloredSparkline` when no
 * `opts.bandFn` is supplied. Absolute-ms latency bands:
 *   - sample <  50 ms → `stateColor.ok`    (green)
 *   - sample <  500 ms → `stateColor.warn` (yellow)
 *   - sample ≥ 500 ms → `stateColor.err`   (red)
 * NaN / Infinity guard: non-finite values fall back to
 * `stateColor.dim`. Pure: zero side-effects. */
export const latencyBandColor: BandFn = (sample: number): string => {
  if (!Number.isFinite(sample)) return stateColor.dim;
  if (sample < LATENCY_GREEN_MAX_MS) return stateColor.ok;
  if (sample < LATENCY_YELLOW_MAX_MS) return stateColor.warn;
  return stateColor.err;
};

export interface ColoredSparklineOptions extends SparklineOptions {
  /** Per-sample color resolver. Default: `latencyBandColor` (absolute-
   * ms bands). May return `""` to skip coloring a specific bar. */
  bandFn?: BandFn;
}

/**
 * Phase 4A-vi — render an array of numbers as a unicode sparkline
 * with PER-BAR color chosen by `opts.bandFn(sample)`. Identical
 * filtering / windowing / normalisation pipeline as `sparkline()`,
 * so the read-only invariant
 *
 *   stripAnsi(coloredSparkline(values, opts)) === sparkline(values, opts)
 *
 * holds for every (values, opts) pair, including the empty / all-
 * invalid / flat-line edge cases. Consecutive bars that resolve to
 * the same color share a single CSI pair (color in / reset out) to
 * keep the output compact.
 *
 * NO_COLOR / non-TTY: when `supportsColor()` returns false, this
 * function falls through to `sparkline()` byte-for-byte (zero ANSI
 * escapes emitted). The `--no-color` CLI flag sets `NO_COLOR=1`
 * inside `index.ts:main`, which `supportsColor()` honours.
 */
export function coloredSparkline(
  values: ReadonlyArray<number>,
  opts: ColoredSparklineOptions = {},
): string {
  const plain = sparkline(values, opts);
  const empty = opts.empty ?? "n/a";
  // Empty / all-invalid: plain `n/a` (or custom placeholder) — no color.
  if (plain === empty) return plain;
  // Non-TTY or NO_COLOR set: byte-equivalent to plain sparkline.
  if (!supportsColor()) return plain;

  // Reconstruct the same `trimmed` window `sparkline()` used so the
  // BandFn sees the SAME samples that produced each glyph. This is
  // simpler and safer than parsing glyphs back into values.
  const width =
    Number.isFinite(opts.width) && opts.width! > 0 ? opts.width! : 24;
  const finite: number[] = [];
  for (const v of values) {
    if (typeof v === "number" && Number.isFinite(v)) finite.push(v);
  }
  const trimmed =
    finite.length > width ? finite.slice(finite.length - width) : finite;

  // Sanity: glyph count must equal trimmed window length. If the
  // contract above ever drifts, fall back to the plain output rather
  // than emit a mis-aligned colored string.
  if (plain.length !== trimmed.length) return plain;

  const bandFn: BandFn = opts.bandFn ?? latencyBandColor;
  let out = "";
  let activeColor: string | null = null;
  for (let i = 0; i < trimmed.length; i++) {
    const glyph = plain[i];
    const target = bandFn(trimmed[i]);
    if (target === "" || target == null) {
      // explicit "no color for this bar" — close any prior color first
      if (activeColor !== null) {
        out += ansi.reset;
        activeColor = null;
      }
      out += glyph;
      continue;
    }
    if (target !== activeColor) {
      if (activeColor !== null) out += ansi.reset;
      out += target;
      activeColor = target;
    }
    out += glyph;
  }
  if (activeColor !== null) out += ansi.reset;
  return out;
}

export interface GaugeOptions {
  /** Cell width of the bar portion (between brackets). Default: 10. */
  width?: number;
  /** Filled cell glyph. Default: "█" (U+2588). */
  fillChar?: string;
  /** Empty cell glyph. Default: "░" (U+2591). */
  emptyChar?: string;
  /** When `true`, NaN / Infinity inputs render their percent label as
   * `"n/a"` (bar still drawn as fully empty). Default: `false`
   * (NaN / Infinity treated as 0 → `"0%"`). */
  naAsText?: boolean;
}

/**
 * Render a horizontal gauge bar `[██████░░░░] 60%` for a unit ratio.
 *
 * Ratios are clamped to `[0, 1]`. NaN / Infinity:
 *   - default: treated as 0 → `[░░░░░░░░░░] 0%`
 *   - with `opts.naAsText = true` → `[░░░░░░░░░░] n/a`
 *
 * The bar's cell width is exactly `opts.width` (default 10); the
 * percentage label is appended after a single ASCII space.
 */
export function gauge(ratio: number, opts: GaugeOptions = {}): string {
  const width =
    Number.isFinite(opts.width) && opts.width! > 0
      ? Math.floor(opts.width!)
      : 10;
  const fillChar = opts.fillChar ?? "\u2588";
  const emptyChar = opts.emptyChar ?? "\u2591";

  const isInvalid = typeof ratio !== "number" || !Number.isFinite(ratio);
  const clamped = isInvalid ? 0 : Math.max(0, Math.min(1, ratio));

  const fillCount = Math.round(clamped * width);
  const emptyCount = Math.max(0, width - fillCount);
  const bar = `${fillChar.repeat(fillCount)}${emptyChar.repeat(emptyCount)}`;

  const label =
    isInvalid && opts.naAsText === true
      ? "n/a"
      : `${Math.round(clamped * 100)}%`;

  return `[${bar}] ${label}`;
}
