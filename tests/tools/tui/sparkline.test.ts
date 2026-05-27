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

import { describe, expect, it } from "vitest";

import { gauge, sparkline } from "../../../src/tools/tui/sparkline.js";
import { cellWidth } from "../../../src/tools/tui/ansi.js";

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
