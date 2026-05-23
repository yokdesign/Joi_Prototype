/**
 * Unit tests for src/providers/stageDirectionSanitizer.ts (GAP-06 P0).
 *
 * Phase 2 P0 contract under test:
 *   - Strip `*…*` from TTS input so the engine does not narrate the marker.
 *   - Return the inner trimmed tokens as `hints`; whitespace-only tokens
 *     are dropped.
 *   - Cross-line `*foo\nbar*` is NOT stripped (regex is newline-aware).
 *   - Underscore `_italic_` is NOT touched (out of scope).
 *   - Collapse double horizontal whitespace and >=3 newlines.
 *   - `stripStageDirections(text)` is equivalent to
 *     `sanitizeStageDirectionsWithHints(text).cleanText`.
 *   - `sanitizeStageDirections` (back-compat alias) resolves to the same
 *     implementation as `sanitizeStageDirectionsWithHints`.
 *
 * These tests are pure (no fs / no network / no clock).
 */

import { describe, expect, it } from "vitest";

import {
  sanitizeStageDirections,
  sanitizeStageDirectionsWithHints,
  stripStageDirections,
} from "../../src/providers/stageDirectionSanitizer.js";

describe("stageDirectionSanitizer — Phase 2 P0 GAP-06 strip contract", () => {
  it("strips a single `*…*` direction and surfaces the trimmed token as a hint", () => {
    const out = sanitizeStageDirectionsWithHints("*呼吸* 你好");
    expect(out.cleanText).toBe("你好");
    expect(out.hints).toEqual(["呼吸"]);
  });

  it("strips multiple markers in input order and preserves each non-empty hint", () => {
    const out = sanitizeStageDirectionsWithHints("*安静地* 我*在这里*。");
    expect(out.cleanText).toBe("我。");
    expect(out.hints).toEqual(["安静地", "在这里"]);
  });

  it("drops whitespace-only markers from hints but still removes them from text", () => {
    // The inner content is just spaces, so trimming reduces it to "" — it
    // must NOT appear in hints, but the marker characters must be gone.
    const out = sanitizeStageDirectionsWithHints("foo *   * bar");
    expect(out.cleanText).toBe("foo bar");
    expect(out.hints).toEqual([]);
  });

  it("returns text unchanged and empty hints when there are no markers", () => {
    const out = sanitizeStageDirectionsWithHints("你好,我在这里。");
    expect(out.cleanText).toBe("你好,我在这里。");
    expect(out.hints).toEqual([]);
  });

  it("does NOT strip cross-line markers (the regex excludes \\n in the inner class)", () => {
    const input = "*呼\n吸* 你好";
    const out = sanitizeStageDirectionsWithHints(input);
    // Regex bails on the newline inside the candidate marker, so the raw
    // asterisks survive into cleanText (after the outer trim/collapse pass).
    // No hint is captured because no balanced *…* match fired.
    expect(out.cleanText).toContain("*呼");
    expect(out.cleanText).toContain("吸*");
    expect(out.hints).toEqual([]);
  });

  it("does NOT touch underscore italic emphasis like `_italic_` (out of scope)", () => {
    const out = sanitizeStageDirectionsWithHints("_quietly_ here");
    expect(out.cleanText).toBe("_quietly_ here");
    expect(out.hints).toEqual([]);
  });

  it("collapses runs of horizontal whitespace left after marker removal", () => {
    // Removing `*foo*` leaves two spaces between "a" and "b" → must collapse.
    const out = sanitizeStageDirectionsWithHints("a *foo* b");
    expect(out.cleanText).toBe("a b");
    expect(out.hints).toEqual(["foo"]);
  });

  it("collapses runs of >=3 newlines into a single blank line", () => {
    // The function leaves a double-newline boundary in place; only >=3 are
    // collapsed. After the outer trim, leading/trailing blanks are removed.
    const out = sanitizeStageDirectionsWithHints("para1\n\n\n\npara2");
    expect(out.cleanText).toBe("para1\n\npara2");
    expect(out.hints).toEqual([]);
  });

  it("returns empty text and empty hints for the empty string", () => {
    const out = sanitizeStageDirectionsWithHints("");
    expect(out.cleanText).toBe("");
    expect(out.hints).toEqual([]);
  });

  it("stripStageDirections(text) === sanitizeStageDirectionsWithHints(text).cleanText for representative inputs", () => {
    const samples = [
      "*呼吸* 你好",
      "*安静地* 我*在这里*。",
      "foo *   * bar",
      "你好,我在这里。",
      "*呼\n吸* 你好",
      "_quietly_ here",
      "a *foo* b",
      "para1\n\n\n\npara2",
      "",
    ];
    for (const s of samples) {
      expect(stripStageDirections(s)).toBe(
        sanitizeStageDirectionsWithHints(s).cleanText,
      );
    }
  });

  it("sanitizeStageDirections (back-compat alias) is identical to sanitizeStageDirectionsWithHints", () => {
    // The alias is literally `export { sanitizeStageDirectionsWithHints as
    // sanitizeStageDirections }`, so both names must resolve to the same
    // function reference (=== check) and produce identical output.
    expect(sanitizeStageDirections).toBe(sanitizeStageDirectionsWithHints);
    const out = sanitizeStageDirections("*low* hi");
    expect(out).toEqual(sanitizeStageDirectionsWithHints("*low* hi"));
  });
});
