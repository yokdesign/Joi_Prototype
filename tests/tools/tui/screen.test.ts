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
  createAltScreenController,
  CSI_ALT_BUFFER_ENTER,
  CSI_ALT_BUFFER_EXIT,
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
  it("start() writes ENTER exactly once", () => {
    const stdout = makeMockTtyStdout();
    const ctrl = createAltScreenController({ stdout });
    ctrl.start();
    expect(stdout.write).toHaveBeenCalledTimes(1);
    expect(stdout.write).toHaveBeenCalledWith(CSI_ALT_BUFFER_ENTER);
    expect(ctrl.isActive()).toBe(true);
  });

  it("stop() writes EXIT exactly once", () => {
    const stdout = makeMockTtyStdout();
    const ctrl = createAltScreenController({ stdout });
    ctrl.start();
    stdout.write.mockClear();
    ctrl.stop();
    expect(stdout.write).toHaveBeenCalledTimes(1);
    expect(stdout.write).toHaveBeenCalledWith(CSI_ALT_BUFFER_EXIT);
    expect(ctrl.isActive()).toBe(false);
  });

  it("start() is idempotent (no duplicate ENTER write)", () => {
    const stdout = makeMockTtyStdout();
    const ctrl = createAltScreenController({ stdout });
    ctrl.start();
    ctrl.start();
    ctrl.start();
    expect(stdout.write).toHaveBeenCalledTimes(1);
    expect(stdout.write).toHaveBeenCalledWith(CSI_ALT_BUFFER_ENTER);
  });

  it("stop() is idempotent (no duplicate EXIT write)", () => {
    const stdout = makeMockTtyStdout();
    const ctrl = createAltScreenController({ stdout });
    ctrl.start();
    ctrl.stop();
    ctrl.stop();
    ctrl.stop();
    // 1 ENTER + 1 EXIT
    expect(stdout.write).toHaveBeenCalledTimes(2);
    expect(stdout.write).toHaveBeenNthCalledWith(1, CSI_ALT_BUFFER_ENTER);
    expect(stdout.write).toHaveBeenNthCalledWith(2, CSI_ALT_BUFFER_EXIT);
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
      CSI_ALT_BUFFER_ENTER,
      CSI_ALT_BUFFER_EXIT,
      CSI_ALT_BUFFER_ENTER,
      CSI_ALT_BUFFER_EXIT,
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
