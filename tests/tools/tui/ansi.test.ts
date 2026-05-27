/**
 * himo-tui Phase 4A-i — width-aware ANSI helper unit tests (per DEC-077).
 *
 * Pure unit coverage of the new helpers in `src/tools/tui/ansi.ts`:
 *   - cellWidth: ASCII / CJK / mixed / fullwidth / halfwidth Katakana /
 *     ANSI CSI / control bytes / ZWJ / VS-16 / emoji / Hangul / Hiragana
 *   - clip: ASCII / CJK / ANSI-coloured / edge cases + width invariant
 *   - padRightByCellWidth / padLeftByCellWidth
 *   - alignLabelValue
 *   - stripAnsi
 *   - panelHeader (cellWidth-aware)
 *
 * Zero-dep: only vitest + standard Node. No external library is
 * imported (per DEC-077 Phase 4A zero-dep lock).
 */

import { describe, expect, it } from "vitest";

import {
  alignLabelValue,
  cellWidth,
  clip,
  padLeftByCellWidth,
  padRightByCellWidth,
  panelHeader,
  stripAnsi,
} from "../../../src/tools/tui/ansi.js";

describe("Phase 4A-i — cellWidth", () => {
  it("returns 0 for empty string", () => {
    expect(cellWidth("")).toBe(0);
  });

  it("counts ASCII as one cell each", () => {
    expect(cellWidth("hello")).toBe(5);
    expect(cellWidth("a b c")).toBe(5);
  });

  it("counts common CJK / Chinese as two cells each", () => {
    expect(cellWidth("中文")).toBe(4);
    expect(cellWidth("你好世界")).toBe(8);
  });

  it("counts mixed ASCII + CJK correctly", () => {
    expect(cellWidth("Hello 世界")).toBe(10);
    expect(cellWidth("a中b")).toBe(4);
  });

  it("counts fullwidth Latin as two cells each", () => {
    expect(cellWidth("ＡＢＣ")).toBe(6);
  });

  it("counts halfwidth Katakana (U+FF61–FF9F) as one cell each", () => {
    expect(cellWidth("ｱｲｳ")).toBe(3);
  });

  it("strips ANSI CSI sequences when computing width", () => {
    expect(cellWidth("\u001b[31mred\u001b[0m")).toBe(3);
    expect(cellWidth("\u001b[1;33mwarn\u001b[0m")).toBe(4);
    expect(cellWidth(`\u001b[2m  Ctrl+C quit\u001b[0m`)).toBe(13);
  });

  it("treats ASCII control bytes as zero-width", () => {
    expect(cellWidth("\u0000")).toBe(0);
    expect(cellWidth("\u001f")).toBe(0);
    expect(cellWidth("\u007f")).toBe(0);
    expect(cellWidth("\u0007abc")).toBe(3);
  });

  it("treats ZWJ (U+200D) and VS-16 (U+FE0F) as zero-width", () => {
    expect(cellWidth("\u200d")).toBe(0);
    expect(cellWidth("\ufe0f")).toBe(0);
  });

  it("counts a basic emoji code point as two cells (conservative)", () => {
    expect(cellWidth("🙂")).toBe(2);
  });

  it("counts a Hangul syllable as two cells", () => {
    expect(cellWidth("한")).toBe(2);
  });

  it("counts a Hiragana code point as two cells", () => {
    expect(cellWidth("あ")).toBe(2);
  });
});

describe("Phase 4A-i — clip", () => {
  it("returns empty when max ≤ 0", () => {
    expect(clip("hello", 0)).toBe("");
    expect(clip("hello", -1)).toBe("");
  });

  it("returns input unchanged when display width ≤ max", () => {
    expect(clip("hello", 5)).toBe("hello");
    expect(clip("hello", 10)).toBe("hello");
    expect(clip("中文", 4)).toBe("中文");
  });

  it("returns just an ellipsis when max === 1 and input is longer", () => {
    expect(clip("hello", 1)).toBe("…");
    expect(clip("中文", 1)).toBe("…");
  });

  it("truncates ASCII to a width-bounded prefix + ellipsis", () => {
    expect(clip("hello world", 5)).toBe("hell…");
    expect(clip("abcdef", 4)).toBe("abc…");
  });

  it("never splits CJK code points and respects cell width", () => {
    const out = clip("中文测试", 4);
    expect(cellWidth(out)).toBeLessThanOrEqual(4);
    expect(out.endsWith("…")).toBe(true);
    expect(out).toBe("中…");
  });

  it("packs as many CJK code points as fit within max - 1", () => {
    const out = clip("中文测试", 6);
    expect(cellWidth(out)).toBeLessThanOrEqual(6);
    expect(out).toBe("中文…");
  });

  it("preserves leading ANSI colour and appends reset after truncation", () => {
    const out = clip("\u001b[31mhello world\u001b[0m", 5);
    expect(out.includes("…")).toBe(true);
    expect(cellWidth(out)).toBeLessThanOrEqual(5);
    expect(out.startsWith("\u001b[31m")).toBe(true);
    expect(out.endsWith("\u001b[0m")).toBe(true);
  });

  it("does not append a redundant reset when input contained no ANSI", () => {
    const out = clip("hello world", 5);
    expect(out.includes("\u001b")).toBe(false);
  });

  it("never produces output wider than `max` across many inputs", () => {
    const samples = [
      "hello",
      "中文测试",
      "Hello 世界 foo",
      "ＡＢＣＤＥ",
      "abc",
      "a",
      "\u001b[33mwarn 状态\u001b[0m",
    ];
    for (const s of samples) {
      for (const m of [0, 1, 2, 3, 5, 8, 12, 20]) {
        expect(cellWidth(clip(s, m))).toBeLessThanOrEqual(m);
      }
    }
  });
});

describe("Phase 4A-i — pad / align", () => {
  it("padRightByCellWidth pads ASCII to target cell width", () => {
    expect(padRightByCellWidth("hi", 5)).toBe("hi   ");
    expect(padRightByCellWidth("", 3)).toBe("   ");
  });

  it("padRightByCellWidth pads CJK to target cell width with ASCII spaces", () => {
    expect(padRightByCellWidth("中", 4)).toBe("中  ");
    expect(cellWidth(padRightByCellWidth("中", 4))).toBe(4);
  });

  it("padRightByCellWidth returns input unchanged when already wider", () => {
    expect(padRightByCellWidth("hello", 3)).toBe("hello");
    expect(padRightByCellWidth("中文", 3)).toBe("中文");
  });

  it("padLeftByCellWidth pads ASCII on the left", () => {
    expect(padLeftByCellWidth("hi", 5)).toBe("   hi");
  });

  it("padLeftByCellWidth pads CJK on the left and reaches exact cell width", () => {
    expect(padLeftByCellWidth("中", 4)).toBe("  中");
    expect(cellWidth(padLeftByCellWidth("中", 4))).toBe(4);
  });

  it("alignLabelValue right-pads label to labelWidth and appends value", () => {
    expect(alignLabelValue("key", "value", 6)).toBe("key    value");
    expect(alignLabelValue("中文", "value", 6)).toBe("中文   value");
    expect(cellWidth(alignLabelValue("中文", "value", 6))).toBe(6 + 1 + 5);
  });

  it("alignLabelValue is byte-equivalent to .padEnd for ASCII labels at the same width", () => {
    const ascii = "interactionState";
    expect(alignLabelValue(ascii, "engaged", 16)).toBe(
      `${ascii.padEnd(16)} engaged`,
    );
  });
});

describe("Phase 4A-i — stripAnsi", () => {
  it("removes simple SGR sequences", () => {
    expect(stripAnsi("\u001b[31mred\u001b[0m")).toBe("red");
  });

  it("removes chained / multi-param SGR sequences", () => {
    expect(stripAnsi("\u001b[1;33;42mwarn\u001b[0m bg")).toBe("warn bg");
  });

  it("leaves text with no ANSI unchanged", () => {
    expect(stripAnsi("plain 中文 text")).toBe("plain 中文 text");
  });
});

describe("Phase 4A-i — panelHeader (cellWidth-aware)", () => {
  it("produces a total cell width equal to `width` for ASCII labels", () => {
    expect(cellWidth(panelHeader("topbar", 30))).toBe(30);
    expect(cellWidth(panelHeader("runtime health", 60))).toBe(60);
  });

  it("does not break when label contains CJK characters", () => {
    const h = panelHeader("中文", 30);
    expect(cellWidth(h)).toBe(30);
    expect(h.includes("中文")).toBe(true);
  });

  it("falls back to a minimal header when the budget is too small", () => {
    const h = panelHeader("verylonglabelname", 8);
    expect(h.startsWith("──")).toBe(true);
    expect(h.toUpperCase().includes("VERYLONGLABELNAME")).toBe(true);
  });
});
