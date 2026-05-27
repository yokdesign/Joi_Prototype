/**
 * himo-tui Phase 4A-iii — zero-dependency unicode sparkline + gauge helpers
 * (per DEC-077 §Phase 4A blueprint).
 *
 * Pure functions, no I/O, no timers, no network. Both helpers produce
 * single-line strings whose cell width is bounded by their `width`
 * option (see `cellWidth` in `./ansi.ts`).
 *
 * Glyph budgets:
 *   - sparkline: U+2581..U+2588 (▁▂▃▄▅▆▇█), East-Asian "Neutral" /
 *     Narrow → 1 cell per glyph.
 *   - gauge fill: U+2588 (█), width 1.
 *   - gauge empty: U+2591 (░), width 1.
 *
 * Non-claims:
 *   - NOT a charting library; one-line low-fi visual cue only.
 *   - NaN / Infinity inputs are filtered (sparkline) or clamped to 0
 *     (gauge), never rendered as a numeric glyph.
 *   - sparkline output is purely informational; identical inputs ALWAYS
 *     produce identical output (deterministic per (values, opts)).
 */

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
