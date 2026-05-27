/**
 * himo-tui Phase 4A-ii — input controller unit tests (zero-dep).
 *
 * Exercises `src/tools/tui/input.ts`:
 *   - `parseKeyByte` — table-driven coverage of the closed Phase 4A-ii
 *     hotkey set { q/Q, r/R, h/H, p/P, Ctrl+C } plus ignored bytes
 *     (ESC, Enter, NUL, space, tab, arrow-key escape leader, etc).
 *   - `createInputController({ stdin, onEvent })` —
 *     - real `process.stdin` in vitest is NOT a TTY → controller is no-op
 *       (asserted explicitly so a future regression that wires raw-mode
 *       handling on a non-TTY would fail loudly here).
 *     - injected PassThrough WITHOUT `isTTY` → no-op (defensive).
 *     - injected PassThrough WITH `isTTY = true` + mocked `setRawMode`:
 *       start() enters raw mode and registers the data listener; single
 *       bytes and multi-byte chunks each dispatch one event per byte in
 *       order; double-start is idempotent; stop() detaches the listener
 *       AND restores `setRawMode(false)`; double-stop is idempotent.
 *
 * Zero-dep: only `vitest` (already a devDependency) and Node built-ins
 * (`node:stream`) are imported.
 */

import { PassThrough } from "node:stream";

import { describe, expect, it, vi } from "vitest";

import {
  createInputController,
  parseKeyByte,
  type InputEvent,
} from "../../../src/tools/tui/input.js";

/** Yield to the microtask queue so PassThrough `"data"` listeners fire. */
function flushIO(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

function makeMockTtyStdin(): PassThrough & {
  isTTY: boolean;
  setRawMode: ReturnType<typeof vi.fn>;
} {
  const stdin = new PassThrough() as PassThrough & {
    isTTY: boolean;
    setRawMode: ReturnType<typeof vi.fn>;
  };
  stdin.isTTY = true;
  stdin.setRawMode = vi.fn();
  return stdin;
}

describe("parseKeyByte — closed Phase 4A-ii hotkey table", () => {
  it.each<[number, InputEvent["kind"]]>([
    [0x03, "quit"], // Ctrl+C
    [0x71, "quit"], // q
    [0x51, "quit"], // Q
    [0x72, "refresh"], // r
    [0x52, "refresh"], // R
    [0x68, "help"], // h
    [0x48, "help"], // H
    [0x70, "pause"], // p
    [0x50, "pause"], // P
    [0x1b, "ignored"], // ESC
    [0x0d, "ignored"], // CR / Enter
    [0x0a, "ignored"], // LF
    [0x20, "ignored"], // space
    [0x09, "ignored"], // TAB
    [0x00, "ignored"], // NUL
    [0x7f, "ignored"], // DEL
    [0x41, "ignored"], // A (not a hotkey)
    [0x7a, "ignored"], // z (not a hotkey)
  ])("byte 0x%s → %s", (byte, kind) => {
    expect(parseKeyByte(byte)).toEqual({ kind, byte });
  });

  it("returns a fresh object each call (no shared mutable singleton)", () => {
    const a = parseKeyByte(0x71);
    const b = parseKeyByte(0x71);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
  });
});

describe("createInputController — TTY gate (no-op branches)", () => {
  it("real process.stdin (vitest non-TTY) yields a no-op controller", () => {
    const onEvent = vi.fn();
    const ctrl = createInputController({ onEvent });
    ctrl.start();
    expect(ctrl.isActive()).toBe(false);
    ctrl.stop();
    expect(onEvent).not.toHaveBeenCalled();
  });

  it("PassThrough WITHOUT isTTY → no-op (defensive, never enters raw mode)", () => {
    const stdin = new PassThrough();
    const onEvent = vi.fn();
    const ctrl = createInputController({
      stdin: stdin as unknown as Parameters<
        typeof createInputController
      >[0]["stdin"],
      onEvent,
    });
    ctrl.start();
    expect(ctrl.isActive()).toBe(false);
    stdin.write(Buffer.from([0x71]));
    return flushIO().then(() => {
      expect(onEvent).not.toHaveBeenCalled();
      ctrl.stop();
    });
  });

  it("PassThrough WITHOUT setRawMode method → no-op", () => {
    const stdin = new PassThrough() as PassThrough & { isTTY: boolean };
    stdin.isTTY = true;
    // intentionally do NOT add setRawMode
    const onEvent = vi.fn();
    const ctrl = createInputController({ stdin, onEvent });
    ctrl.start();
    expect(ctrl.isActive()).toBe(false);
  });
});

describe("createInputController — active branch (TTY mock)", () => {
  it("single byte → single dispatch", async () => {
    const stdin = makeMockTtyStdin();
    const onEvent = vi.fn();
    const ctrl = createInputController({ stdin, onEvent });
    ctrl.start();
    expect(ctrl.isActive()).toBe(true);
    expect(stdin.setRawMode).toHaveBeenCalledWith(true);

    stdin.write(Buffer.from([0x71])); // q
    await flushIO();
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith({ kind: "quit", byte: 0x71 });

    ctrl.stop();
  });

  it("multi-byte chunk → dispatch in byte order", async () => {
    const stdin = makeMockTtyStdin();
    const onEvent = vi.fn();
    const ctrl = createInputController({ stdin, onEvent });
    ctrl.start();

    stdin.write(Buffer.from([0x72, 0x70, 0x68, 0x71])); // r p h q
    await flushIO();

    expect(onEvent).toHaveBeenCalledTimes(4);
    expect(onEvent.mock.calls[0][0]).toEqual({ kind: "refresh", byte: 0x72 });
    expect(onEvent.mock.calls[1][0]).toEqual({ kind: "pause", byte: 0x70 });
    expect(onEvent.mock.calls[2][0]).toEqual({ kind: "help", byte: 0x68 });
    expect(onEvent.mock.calls[3][0]).toEqual({ kind: "quit", byte: 0x71 });

    ctrl.stop();
  });

  it("dispatches Ctrl+C (0x03) as quit (raw-mode parity with SIGINT)", async () => {
    const stdin = makeMockTtyStdin();
    const onEvent = vi.fn();
    const ctrl = createInputController({ stdin, onEvent });
    ctrl.start();
    stdin.write(Buffer.from([0x03]));
    await flushIO();
    expect(onEvent).toHaveBeenCalledWith({ kind: "quit", byte: 0x03 });
    ctrl.stop();
  });

  it("delivers ignored events alongside actionable ones (caller may log / count)", async () => {
    const stdin = makeMockTtyStdin();
    const onEvent = vi.fn();
    const ctrl = createInputController({ stdin, onEvent });
    ctrl.start();
    stdin.write(Buffer.from([0x71, 0x1b, 0x72, 0x0d])); // q ESC r CR
    await flushIO();
    expect(onEvent).toHaveBeenCalledTimes(4);
    expect(onEvent.mock.calls.map((c) => c[0].kind)).toEqual([
      "quit",
      "ignored",
      "refresh",
      "ignored",
    ]);
    ctrl.stop();
  });

  it("start() is idempotent (no duplicate listener)", async () => {
    const stdin = makeMockTtyStdin();
    const onEvent = vi.fn();
    const ctrl = createInputController({ stdin, onEvent });
    ctrl.start();
    ctrl.start();
    ctrl.start();
    expect(stdin.setRawMode).toHaveBeenCalledTimes(1);
    stdin.write(Buffer.from([0x71]));
    await flushIO();
    expect(onEvent).toHaveBeenCalledTimes(1); // not 3
    ctrl.stop();
  });

  it("stop() is idempotent and restores setRawMode(false)", () => {
    const stdin = makeMockTtyStdin();
    const onEvent = vi.fn();
    const ctrl = createInputController({ stdin, onEvent });
    ctrl.start();
    ctrl.stop();
    ctrl.stop();
    ctrl.stop();
    expect(ctrl.isActive()).toBe(false);
    expect(stdin.setRawMode).toHaveBeenCalledWith(false);
    // setRawMode call count: 1 × true (start) + 1 × false (first stop)
    expect(stdin.setRawMode).toHaveBeenCalledTimes(2);
  });

  it("stop() detaches the listener so subsequent writes do not dispatch", async () => {
    const stdin = makeMockTtyStdin();
    const onEvent = vi.fn();
    const ctrl = createInputController({ stdin, onEvent });
    ctrl.start();
    stdin.write(Buffer.from([0x71]));
    await flushIO();
    expect(onEvent).toHaveBeenCalledTimes(1);
    ctrl.stop();
    stdin.write(Buffer.from([0x72]));
    await flushIO();
    expect(onEvent).toHaveBeenCalledTimes(1); // unchanged
  });

  it("survives setRawMode throwing on start (degrades to no-op)", () => {
    const stdin = makeMockTtyStdin();
    stdin.setRawMode = vi.fn(() => {
      throw new Error("EPIPE-like raw-mode failure");
    });
    const onEvent = vi.fn();
    const ctrl = createInputController({ stdin, onEvent });
    expect(() => ctrl.start()).not.toThrow();
    expect(ctrl.isActive()).toBe(false);
  });

  it("string chunk (utf8) is converted to bytes and dispatched", async () => {
    const stdin = makeMockTtyStdin();
    const onEvent = vi.fn();
    const ctrl = createInputController({ stdin, onEvent });
    ctrl.start();
    stdin.write("q");
    await flushIO();
    expect(onEvent).toHaveBeenCalledWith({ kind: "quit", byte: 0x71 });
    ctrl.stop();
  });
});
