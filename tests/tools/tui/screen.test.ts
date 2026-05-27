/**
 * himo-tui Phase 4A-iv — alt-screen controller unit tests (zero-dep).
 *
 * Exercises `src/tools/tui/screen.ts`:
 *   - `CSI_ALT_BUFFER_ENTER` === "\x1b[?1049h"
 *   - `CSI_ALT_BUFFER_EXIT`  === "\x1b[?1049l"
 *   - `createAltScreenController`:
 *     - real `process.stdout` in vitest is NOT a TTY → no-op
 *     - mock stdout WITHOUT `isTTY` → no-op (defensive)
 *     - mock stdout WITH `isTTY = true`:
 *       - start() writes ENTER once; double-start is idempotent
 *       - stop()  writes EXIT  once; double-stop  is idempotent
 *       - alternating start/stop/start/stop writes the expected sequence
 *       - isActive() tracks correctly
 *       - errors thrown by stdout.write are swallowed (best-effort exit)
 *
 * Zero-dep: only `vitest` and Node built-ins.
 */

import { describe, expect, it, vi } from "vitest";

import {
  ALT_SCREEN_ENTER,
  ALT_SCREEN_EXIT,
  createAltScreenController,
  CSI_ALT_BUFFER_ENTER,
  CSI_ALT_BUFFER_EXIT,
  CSI_CURSOR_HOME,
  CSI_ERASE_DISPLAY_BELOW,
  CSI_ERASE_LINE_RIGHT,
  CSI_HIDE_CURSOR,
  CSI_SHOW_CURSOR,
  paintFrame,
} from "../../../src/tools/tui/screen.js";

interface MockStdout {
  isTTY?: boolean;
  write: ReturnType<typeof vi.fn>;
}

function makeMockTtyStdout(): MockStdout {
  return {
    isTTY: true,
    write: vi.fn(() => true),
  };
}

describe("CSI alt-buffer constants", () => {
  it("CSI_ALT_BUFFER_ENTER is xterm DECSET 1049 (`ESC [ ? 1049 h`)", () => {
    expect(CSI_ALT_BUFFER_ENTER).toBe("\x1b[?1049h");
  });

  it("CSI_ALT_BUFFER_EXIT is xterm DECRST 1049 (`ESC [ ? 1049 l`)", () => {
    expect(CSI_ALT_BUFFER_EXIT).toBe("\x1b[?1049l");
  });

  it("Phase 4A-v: CSI_HIDE_CURSOR / CSI_SHOW_CURSOR are DECTCEM (`ESC [ ? 25 l/h`)", () => {
    expect(CSI_HIDE_CURSOR).toBe("\x1b[?25l");
    expect(CSI_SHOW_CURSOR).toBe("\x1b[?25h");
  });

  it("Phase 4A-v: ALT_SCREEN_ENTER bundles alt-buffer-enter + hide-cursor (in that order)", () => {
    expect(ALT_SCREEN_ENTER).toBe(`${CSI_ALT_BUFFER_ENTER}${CSI_HIDE_CURSOR}`);
  });

  it("Phase 4A-v: ALT_SCREEN_EXIT bundles show-cursor + alt-buffer-exit (in that order)", () => {
    expect(ALT_SCREEN_EXIT).toBe(`${CSI_SHOW_CURSOR}${CSI_ALT_BUFFER_EXIT}`);
  });

  it("Phase 4A-v: smooth-redraw CSI primitives are the canonical CSI H / K / J", () => {
    expect(CSI_CURSOR_HOME).toBe("\x1b[H");
    expect(CSI_ERASE_LINE_RIGHT).toBe("\x1b[K");
    expect(CSI_ERASE_DISPLAY_BELOW).toBe("\x1b[J");
  });
});

describe("createAltScreenController — TTY gate (no-op branches)", () => {
  it("real process.stdout (vitest non-TTY) yields a no-op controller", () => {
    const ctrl = createAltScreenController();
    ctrl.start();
    expect(ctrl.isActive()).toBe(false);
    ctrl.stop();
    expect(ctrl.isActive()).toBe(false);
  });

  it("mock stdout WITHOUT isTTY → no-op (defensive)", () => {
    const stdout: MockStdout = { write: vi.fn() };
    const ctrl = createAltScreenController({ stdout });
    ctrl.start();
    ctrl.stop();
    expect(stdout.write).not.toHaveBeenCalled();
    expect(ctrl.isActive()).toBe(false);
  });

  it("mock stdout with isTTY=false explicitly → no-op", () => {
    const stdout: MockStdout = { isTTY: false, write: vi.fn() };
    const ctrl = createAltScreenController({ stdout });
    ctrl.start();
    expect(stdout.write).not.toHaveBeenCalled();
    expect(ctrl.isActive()).toBe(false);
  });
});

describe("createAltScreenController — active branch (TTY mock)", () => {
  it("Phase 4A-v: start() writes the composite ENTER+HIDE_CURSOR atomically", () => {
    const stdout = makeMockTtyStdout();
    const ctrl = createAltScreenController({ stdout });
    ctrl.start();
    expect(stdout.write).toHaveBeenCalledTimes(1);
    expect(stdout.write).toHaveBeenCalledWith(ALT_SCREEN_ENTER);
    // sanity: the composite begins with alt-buffer-enter, then hide-cursor
    expect(ALT_SCREEN_ENTER.startsWith(CSI_ALT_BUFFER_ENTER)).toBe(true);
    expect(ALT_SCREEN_ENTER.endsWith(CSI_HIDE_CURSOR)).toBe(true);
    expect(ctrl.isActive()).toBe(true);
  });

  it("Phase 4A-v: stop() writes the composite SHOW_CURSOR+EXIT atomically", () => {
    const stdout = makeMockTtyStdout();
    const ctrl = createAltScreenController({ stdout });
    ctrl.start();
    stdout.write.mockClear();
    ctrl.stop();
    expect(stdout.write).toHaveBeenCalledTimes(1);
    expect(stdout.write).toHaveBeenCalledWith(ALT_SCREEN_EXIT);
    // sanity: show-cursor FIRST, alt-buffer-exit SECOND (order matters
    // — see screen.ts comment for rationale).
    expect(ALT_SCREEN_EXIT.startsWith(CSI_SHOW_CURSOR)).toBe(true);
    expect(ALT_SCREEN_EXIT.endsWith(CSI_ALT_BUFFER_EXIT)).toBe(true);
    expect(ctrl.isActive()).toBe(false);
  });

  it("start() is idempotent (no duplicate ENTER write)", () => {
    const stdout = makeMockTtyStdout();
    const ctrl = createAltScreenController({ stdout });
    ctrl.start();
    ctrl.start();
    ctrl.start();
    expect(stdout.write).toHaveBeenCalledTimes(1);
    expect(stdout.write).toHaveBeenCalledWith(ALT_SCREEN_ENTER);
  });

  it("stop() is idempotent (no duplicate EXIT write)", () => {
    const stdout = makeMockTtyStdout();
    const ctrl = createAltScreenController({ stdout });
    ctrl.start();
    ctrl.stop();
    ctrl.stop();
    ctrl.stop();
    // 1 composite ENTER + 1 composite EXIT
    expect(stdout.write).toHaveBeenCalledTimes(2);
    expect(stdout.write).toHaveBeenNthCalledWith(1, ALT_SCREEN_ENTER);
    expect(stdout.write).toHaveBeenNthCalledWith(2, ALT_SCREEN_EXIT);
  });

  it("stop() without prior start() is a no-op (no spurious EXIT)", () => {
    const stdout = makeMockTtyStdout();
    const ctrl = createAltScreenController({ stdout });
    ctrl.stop();
    expect(stdout.write).not.toHaveBeenCalled();
    expect(ctrl.isActive()).toBe(false);
  });

  it("alternating start/stop/start/stop writes the expected sequence", () => {
    const stdout = makeMockTtyStdout();
    const ctrl = createAltScreenController({ stdout });
    ctrl.start();
    ctrl.stop();
    ctrl.start();
    ctrl.stop();
    expect(stdout.write).toHaveBeenCalledTimes(4);
    expect(stdout.write.mock.calls.map((c) => c[0])).toEqual([
      ALT_SCREEN_ENTER,
      ALT_SCREEN_EXIT,
      ALT_SCREEN_ENTER,
      ALT_SCREEN_EXIT,
    ]);
  });

  it("survives stdout.write throwing on start (stays in main buffer)", () => {
    const stdout: MockStdout = {
      isTTY: true,
      write: vi.fn(() => {
        throw new Error("EPIPE-like write failure");
      }),
    };
    const ctrl = createAltScreenController({ stdout });
    expect(() => ctrl.start()).not.toThrow();
    expect(ctrl.isActive()).toBe(false);
  });

  it("survives stdout.write throwing on stop (degrades gracefully)", () => {
    let throwOnNext = false;
    const stdout: MockStdout = {
      isTTY: true,
      write: vi.fn(() => {
        if (throwOnNext) throw new Error("EPIPE-like write failure");
        return true;
      }),
    };
    const ctrl = createAltScreenController({ stdout });
    ctrl.start();
    throwOnNext = true;
    expect(() => ctrl.stop()).not.toThrow();
    expect(ctrl.isActive()).toBe(false);
  });
});

// ---------- Phase 4A-v: paintFrame smooth-redraw -------------------------

describe("paintFrame — Phase 4A-v smooth-redraw (default mode)", () => {
  it("first paint uses CSI 2J + home (one-time alt-buffer setup)", () => {
    const writes: string[] = [];
    paintFrame("line1\nline2\nline3", {
      noClear: false,
      isFirstFrame: true,
      writer: (s) => writes.push(s),
    });
    expect(writes).toHaveLength(1);
    expect(writes[0].startsWith("\x1b[2J\x1b[H")).toBe(true);
    expect(writes[0]).toContain("line1");
    expect(writes[0]).toContain("line2");
    expect(writes[0]).toContain("line3");
  });

  it("subsequent paints use CSI H (cursor home only) — NO CSI 2J clear-screen", () => {
    const writes: string[] = [];
    paintFrame("line1\nline2", {
      noClear: false,
      isFirstFrame: false,
      writer: (s) => writes.push(s),
    });
    expect(writes).toHaveLength(1);
    expect(writes[0].startsWith(CSI_CURSOR_HOME)).toBe(true);
    expect(writes[0].startsWith("\x1b[2J")).toBe(false);
  });

  it("every logical line of a smooth-redraw paint carries an erase-to-EOL terminator", () => {
    const writes: string[] = [];
    paintFrame("aaa\nbbb\nccc", {
      noClear: false,
      isFirstFrame: false,
      writer: (s) => writes.push(s),
    });
    // 3 input lines → 3 occurrences of CSI K interleaved between content
    const occurrences = writes[0].split(CSI_ERASE_LINE_RIGHT).length - 1;
    expect(occurrences).toBe(3);
  });

  it("smooth-redraw paint ends with CSI J (erase below) so taller prior frames are cleaned up", () => {
    const writes: string[] = [];
    paintFrame("short", {
      noClear: false,
      isFirstFrame: false,
      writer: (s) => writes.push(s),
    });
    expect(writes[0].endsWith(CSI_ERASE_DISPLAY_BELOW)).toBe(true);
  });

  it("first paint also ends with CSI J (first frame still bounds the dirty region)", () => {
    const writes: string[] = [];
    paintFrame("hello", {
      noClear: false,
      isFirstFrame: true,
      writer: (s) => writes.push(s),
    });
    expect(writes[0].endsWith(CSI_ERASE_DISPLAY_BELOW)).toBe(true);
  });

  it("--no-clear mode is UNCHANGED: first frame is plain content + newline", () => {
    const writes: string[] = [];
    paintFrame("xyz", {
      noClear: true,
      isFirstFrame: true,
      writer: (s) => writes.push(s),
    });
    // exactly one write, no ANSI CSI screens / cursor sequences
    expect(writes).toHaveLength(1);
    expect(writes[0]).toBe("xyz\n");
    expect(writes[0].includes("\x1b[2J")).toBe(false);
    expect(writes[0].includes(CSI_CURSOR_HOME)).toBe(false);
    expect(writes[0].includes(CSI_ERASE_LINE_RIGHT)).toBe(false);
    expect(writes[0].includes(CSI_ERASE_DISPLAY_BELOW)).toBe(false);
  });

  it("--no-clear mode subsequent frames write separator + content (two writes, neither contains CSI 2J)", () => {
    const writes: string[] = [];
    paintFrame("xyz", {
      noClear: true,
      isFirstFrame: false,
      writer: (s) => writes.push(s),
    });
    expect(writes).toHaveLength(2);
    expect(writes[0]).toMatch(/^\n═+\n$/);
    expect(writes[1]).toBe("xyz\n");
    expect(writes.every((w) => !w.includes("\x1b[2J"))).toBe(true);
  });
});
