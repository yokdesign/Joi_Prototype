/**
 * himo-tui Phase 4A-iii — sparkline + gauge zero-dep helper unit tests
 * (per DEC-077).
 *
 * Pure unit coverage of `src/tools/tui/sparkline.ts`:
 *   - sparkline: empty / single / equal / increasing / decreasing /
 *     NaN-Infinity filter / width clip / explicit min/max / 8-level map
 *   - gauge: 0% / 50% / 100% / below-0 clamp / above-1 clamp /
 *     NaN handling (default vs naAsText) / width customisation
 *
 * Zero-dep: only vitest + standard Node. No external library is
 * imported (per DEC-077 Phase 4A zero-dep lock).
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  coloredSparkline,
  gauge,
  latencyBandColor,
  sparkline,
  type BandFn,
} from "../../../src/tools/tui/sparkline.js";
import {
  cellWidth,
  stateColor,
  stripAnsi,
} from "../../../src/tools/tui/ansi.js";

const SPARK_LEVELS = ["\u2581", "\u2582", "\u2583", "\u2584", "\u2585", "\u2586", "\u2587", "\u2588"];
const SPARK_FLAT = SPARK_LEVELS[3];

describe("Phase 4A-iii — sparkline", () => {
  it("returns 'n/a' for an empty input array", () => {
    expect(sparkline([])).toBe("n/a");
  });

  it("respects a custom empty placeholder", () => {
    expect(sparkline([], { empty: "—" })).toBe("—");
    expect(sparkline([], { empty: "" })).toBe("");
  });

  it("renders a single finite value as the flat-level glyph", () => {
    expect(sparkline([42])).toBe(SPARK_FLAT);
  });

  it("renders all-equal values as repeated flat-level glyphs", () => {
    expect(sparkline([7, 7, 7, 7])).toBe(SPARK_FLAT.repeat(4));
  });

  it("renders strictly increasing values as monotonically increasing glyph levels", () => {
    const out = sparkline([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(out.length).toBe(8);
    expect(out[0]).toBe(SPARK_LEVELS[0]);
    expect(out[out.length - 1]).toBe(SPARK_LEVELS[7]);
    for (let i = 1; i < out.length; i++) {
      const prev = SPARK_LEVELS.indexOf(out[i - 1]);
      const curr = SPARK_LEVELS.indexOf(out[i]);
      expect(curr).toBeGreaterThanOrEqual(prev);
    }
  });

  it("renders strictly decreasing values as monotonically decreasing glyph levels", () => {
    const out = sparkline([8, 7, 6, 5, 4, 3, 2, 1]);
    expect(out.length).toBe(8);
    expect(out[0]).toBe(SPARK_LEVELS[7]);
    expect(out[out.length - 1]).toBe(SPARK_LEVELS[0]);
  });

  it("filters NaN, +Infinity, -Infinity from the input", () => {
    expect(sparkline([Number.NaN])).toBe("n/a");
    expect(sparkline([Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])).toBe("n/a");
    const out = sparkline([1, Number.NaN, 2, Number.POSITIVE_INFINITY, 3]);
    expect(out.length).toBe(3);
    expect(out[0]).toBe(SPARK_LEVELS[0]);
    expect(out[2]).toBe(SPARK_LEVELS[7]);
  });

  it("renders at most `width` glyphs and keeps the tail when input is longer", () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const out = sparkline(values, { width: 5 });
    expect(out.length).toBe(5);
    expect(out[0]).toBe(SPARK_LEVELS[0]);
    expect(out[out.length - 1]).toBe(SPARK_LEVELS[7]);
  });

  it("honours explicit min/max for normalisation", () => {
    const out = sparkline([5], { min: 0, max: 100 });
    expect(out).toBe(SPARK_LEVELS[0]);
    const out2 = sparkline([95], { min: 0, max: 100 });
    expect(out2).toBe(SPARK_LEVELS[7]);
  });

  it("clamps out-of-range values to the [min, max] envelope when both are set", () => {
    const out = sparkline([-50, 0, 50, 100, 200], { min: 0, max: 100, width: 24 });
    expect(out.length).toBe(5);
    expect(out[0]).toBe(SPARK_LEVELS[0]);
    expect(out[4]).toBe(SPARK_LEVELS[7]);
  });

  it("default width is 24", () => {
    const values: number[] = [];
    for (let i = 0; i < 30; i++) values.push(i);
    const out = sparkline(values);
    expect(out.length).toBe(24);
  });

  it("produces output whose cellWidth equals its glyph count (each glyph is 1 cell)", () => {
    const out = sparkline([1, 2, 3, 4, 5]);
    expect(cellWidth(out)).toBe(5);
  });
});

describe("Phase 4A-iii — gauge", () => {
  it("renders ratio 0 as a fully empty bar", () => {
    expect(gauge(0)).toBe("[\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591] 0%");
  });

  it("renders ratio 0.5 as a half-filled bar with 50% label", () => {
    const out = gauge(0.5);
    expect(out).toBe("[\u2588\u2588\u2588\u2588\u2588\u2591\u2591\u2591\u2591\u2591] 50%");
  });

  it("renders ratio 1 as a fully filled bar with 100% label", () => {
    expect(gauge(1)).toBe("[\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588] 100%");
  });

  it("clamps ratios below 0 to 0%", () => {
    expect(gauge(-0.25)).toBe(gauge(0));
    expect(gauge(-100)).toBe(gauge(0));
  });

  it("clamps ratios above 1 to 100%", () => {
    expect(gauge(1.5)).toBe(gauge(1));
    expect(gauge(42)).toBe(gauge(1));
  });

  it("treats NaN as 0 by default", () => {
    expect(gauge(Number.NaN)).toBe(gauge(0));
    expect(gauge(Number.POSITIVE_INFINITY)).toBe(gauge(0));
    expect(gauge(Number.NEGATIVE_INFINITY)).toBe(gauge(0));
  });

  it("renders NaN as 'n/a' label when naAsText is true (bar still empty)", () => {
    const out = gauge(Number.NaN, { naAsText: true });
    expect(out).toBe("[\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591] n/a");
  });

  it("respects a custom width", () => {
    const out = gauge(0.5, { width: 4 });
    expect(out).toBe("[\u2588\u2588\u2591\u2591] 50%");
  });

  it("respects custom fill / empty chars", () => {
    expect(gauge(0.5, { width: 4, fillChar: "#", emptyChar: "-" })).toBe("[##--] 50%");
  });

  it("output cellWidth equals `2 + width + 1 + len(label)` for ASCII labels", () => {
    const out = gauge(0.6, { width: 10 });
    expect(out).toBe("[\u2588\u2588\u2588\u2588\u2588\u2588\u2591\u2591\u2591\u2591] 60%");
    expect(cellWidth(out)).toBe(2 + 10 + 1 + 3);
  });

  it("default width is 10", () => {
    const out = gauge(0.5);
    const inside = out.slice(1, out.indexOf("]"));
    expect(inside.length).toBe(10);
  });
});

// ---------- Phase 4A-vi — coloredSparkline + latencyBandColor ----------

/** Force `supportsColor()` to return `true` for the duration of a test
 * by stamping a TTY-like shape onto `process.stdout`. This is the same
 * trick `--no-color` tests use — `supportsColor()` checks
 * `process.env.NO_COLOR` first (we ensure it's unset) then
 * `process.stdout.isTTY` (we set it true). */
function withColorSupport(): { restore: () => void } {
  const prevTTY = (process.stdout as { isTTY?: boolean }).isTTY;
  const prevNoColor = process.env.NO_COLOR;
  Object.defineProperty(process.stdout, "isTTY", {
    configurable: true,
    value: true,
    writable: true,
  });
  delete process.env.NO_COLOR;
  return {
    restore: () => {
      Object.defineProperty(process.stdout, "isTTY", {
        configurable: true,
        value: prevTTY,
        writable: true,
      });
      if (prevNoColor != null) {
        process.env.NO_COLOR = prevNoColor;
      } else {
        delete process.env.NO_COLOR;
      }
    },
  };
}

describe("Phase 4A-vi — latencyBandColor", () => {
  it("maps <50ms to stateColor.ok (green)", () => {
    expect(latencyBandColor(0)).toBe(stateColor.ok);
    expect(latencyBandColor(1)).toBe(stateColor.ok);
    expect(latencyBandColor(49.999)).toBe(stateColor.ok);
  });

  it("maps the [50ms, 500ms) band to stateColor.warn (yellow)", () => {
    expect(latencyBandColor(50)).toBe(stateColor.warn);
    expect(latencyBandColor(100)).toBe(stateColor.warn);
    expect(latencyBandColor(499.999)).toBe(stateColor.warn);
  });

  it("maps >=500ms to stateColor.err (red)", () => {
    expect(latencyBandColor(500)).toBe(stateColor.err);
    expect(latencyBandColor(1000)).toBe(stateColor.err);
    expect(latencyBandColor(1e6)).toBe(stateColor.err);
  });

  it("guards NaN / Infinity by falling back to stateColor.dim", () => {
    expect(latencyBandColor(Number.NaN)).toBe(stateColor.dim);
    expect(latencyBandColor(Number.POSITIVE_INFINITY)).toBe(stateColor.dim);
    expect(latencyBandColor(Number.NEGATIVE_INFINITY)).toBe(stateColor.dim);
  });
});

describe("Phase 4A-vi — coloredSparkline (NO_COLOR / non-TTY path)", () => {
  // No `withColorSupport()` here — vitest defaults give us
  // non-TTY stdout, so supportsColor() returns false naturally.

  it("returns the placeholder for empty input (no ANSI)", () => {
    expect(coloredSparkline([])).toBe("n/a");
    expect(coloredSparkline([], { empty: "—" })).toBe("—");
  });

  it("filters NaN / +Infinity / -Infinity (same as sparkline)", () => {
    const all = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
    expect(coloredSparkline(all)).toBe("n/a");
    expect(coloredSparkline(all)).toBe(sparkline(all));
  });

  it("non-TTY path: coloredSparkline(values, opts) === sparkline(values, opts) byte-for-byte", () => {
    const cases: Array<[number[], Record<string, unknown>]> = [
      [[1, 2, 3, 4, 5], {}],
      [[10, 60, 600, 1000], {}],
      [[7, 7, 7, 7], {}],
      [[1, Number.NaN, 600, 3], {}],
      [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], { width: 5 }],
      [[5], { min: 0, max: 100 }],
      [[], { empty: "—" }],
    ];
    for (const [values, opts] of cases) {
      expect(coloredSparkline(values, opts)).toBe(sparkline(values, opts));
    }
  });

  it("emits ZERO ANSI escape bytes under NO_COLOR / non-TTY", () => {
    const out = coloredSparkline([1, 50, 600], {});
    expect(out.includes("\x1b[")).toBe(false);
  });

  it("respects NO_COLOR=1 even if stdout is a TTY", () => {
    const handle = withColorSupport();
    try {
      process.env.NO_COLOR = "1";
      const out = coloredSparkline([1, 60, 700]);
      expect(out.includes("\x1b[")).toBe(false);
      expect(out).toBe(sparkline([1, 60, 700]));
    } finally {
      handle.restore();
    }
  });
});

describe("Phase 4A-vi — coloredSparkline (color-enabled path)", () => {
  let handle: { restore: () => void };

  beforeEach(() => {
    handle = withColorSupport();
  });
  afterEach(() => {
    handle.restore();
  });

  it("stripAnsi(coloredSparkline(v, o)) === sparkline(v, o) — contract", () => {
    const cases: Array<[number[], Record<string, unknown>]> = [
      [[1, 60, 600], {}],
      [[1, 2, 3, 4, 5, 6, 7, 8], {}],
      [[800, 800, 800], {}],
      [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], { width: 5 }],
      [[1, Number.NaN, 600, 3], {}],
      [[10, 20, 30, 40, 50, 60, 70, 80], { width: 4 }],
    ];
    for (const [values, opts] of cases) {
      const colored = coloredSparkline(values, opts);
      expect(stripAnsi(colored)).toBe(sparkline(values, opts));
    }
  });

  it("includes 256-color foreground escape sequences when at least one bar has color", () => {
    const out = coloredSparkline([1, 60, 600]);
    expect(out).toMatch(/\x1b\[38;5;\d{1,3}m/);
  });

  it("a single low-latency bar (<50ms) carries the green code", () => {
    const out = coloredSparkline([10]);
    expect(out).toContain(stateColor.ok);
    expect(out).not.toContain(stateColor.warn);
    expect(out).not.toContain(stateColor.err);
  });

  it("a single medium-latency bar (50-500ms) carries the yellow code", () => {
    const out = coloredSparkline([200]);
    expect(out).toContain(stateColor.warn);
    expect(out).not.toContain(stateColor.ok);
    expect(out).not.toContain(stateColor.err);
  });

  it("a single high-latency bar (>=500ms spike) carries the red code", () => {
    const out = coloredSparkline([800]);
    expect(out).toContain(stateColor.err);
    expect(out).not.toContain(stateColor.ok);
    expect(out).not.toContain(stateColor.warn);
  });

  it("a mixed sample carries all three band colors (green + yellow + red)", () => {
    const out = coloredSparkline([5, 200, 800]);
    expect(out).toContain(stateColor.ok);
    expect(out).toContain(stateColor.warn);
    expect(out).toContain(stateColor.err);
  });

  it("coalesces consecutive same-color bars into a single CSI pair (no per-glyph reset spam)", () => {
    const out = coloredSparkline([10, 11, 12, 13, 14]); // all <50ms → all green
    const resetCount = (out.match(/\x1b\[0m/g) ?? []).length;
    // exactly one OPEN green CSI and exactly one CLOSE reset for the
    // whole run of five glyphs (run-length coalescing).
    expect(resetCount).toBe(1);
    const openCount = (out.match(/\x1b\[38;5;\d{1,3}m/g) ?? []).length;
    expect(openCount).toBe(1);
  });

  it("the band-transition between green→red emits both colors", () => {
    const out = coloredSparkline([10, 10, 800, 800]); // green green red red
    const transitions = (out.match(/\x1b\[38;5;\d{1,3}m/g) ?? []).length;
    expect(transitions).toBe(2);
  });

  it("a custom BandFn overrides the default latency mapping", () => {
    const constantPurple: BandFn = () => "\x1b[38;5;171m";
    const out = coloredSparkline([1, 100, 1000], { bandFn: constantPurple });
    expect(out).toContain("\x1b[38;5;171m");
    expect(out).not.toContain(stateColor.ok);
    expect(out).not.toContain(stateColor.warn);
    expect(out).not.toContain(stateColor.err);
  });

  it("a BandFn that returns '' skips coloring for that bar (and closes any active color)", () => {
    const onlyMid: BandFn = (s) => (s >= 50 && s < 500 ? stateColor.warn : "");
    const out = coloredSparkline([1, 100, 1000], { bandFn: onlyMid });
    // only the middle bar (100ms) gets the warn color
    expect(out).toContain(stateColor.warn);
    expect(stripAnsi(out)).toBe(sparkline([1, 100, 1000]));
  });

  it("cellWidth(coloredSparkline) equals the glyph count (ANSI is width 0)", () => {
    const out = coloredSparkline([1, 100, 600, 50, 5]);
    expect(cellWidth(out)).toBe(5);
  });

  it("empty placeholder is returned WITHOUT ANSI even under color support", () => {
    const out = coloredSparkline([], { empty: "—" });
    expect(out).toBe("—");
    expect(out.includes("\x1b[")).toBe(false);
  });

  it("a single-value flat-line gets one solid color block (its band)", () => {
    const out = coloredSparkline([42]); // <50ms → green
    expect(stripAnsi(out)).toBe(sparkline([42])); // flat-level glyph
    expect(out.startsWith(stateColor.ok)).toBe(true);
    expect(out.endsWith("\x1b[0m")).toBe(true);
  });

  it("an all-equal high-latency run renders the flat-level glyph string in red", () => {
    const out = coloredSparkline([800, 800, 800, 800]);
    expect(stripAnsi(out)).toBe(sparkline([800, 800, 800, 800]));
    expect(out).toContain(stateColor.err);
    expect(out).not.toContain(stateColor.ok);
  });
});
