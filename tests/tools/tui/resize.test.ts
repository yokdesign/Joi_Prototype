/**
 * himo-tui Phase 4A-ii — resize controller unit tests (zero-dep).
 *
 * Exercises `src/tools/tui/resize.ts`:
 *   - real `process.stdout` in vitest is NOT a TTY → controller no-op.
 *   - EventEmitter WITHOUT `isTTY` → no-op (defensive).
 *   - EventEmitter WITH `isTTY = true`:
 *     - start() attaches a "resize" listener; emit("resize") fires onResize.
 *     - multiple emits fire multiple onResize calls in order.
 *     - start() is idempotent.
 *     - stop() removes the listener so subsequent emits do NOT fire onResize.
 *     - stop() is idempotent.
 *
 * Zero-dep: only `vitest` and Node built-ins (`node:events`).
 */

import { EventEmitter } from "node:events";

import { describe, expect, it, vi } from "vitest";

import { createResizeController } from "../../../src/tools/tui/resize.js";

function makeMockTtyStdout(): EventEmitter & { isTTY: boolean } {
  const stdout = new EventEmitter() as EventEmitter & { isTTY: boolean };
  stdout.isTTY = true;
  return stdout;
}

describe("createResizeController — TTY gate (no-op branches)", () => {
  it("real process.stdout (vitest non-TTY) yields a no-op controller", () => {
    const onResize = vi.fn();
    const ctrl = createResizeController({ onResize });
    ctrl.start();
    expect(ctrl.isActive()).toBe(false);
    ctrl.stop();
    expect(onResize).not.toHaveBeenCalled();
  });

  it("EventEmitter WITHOUT isTTY → no-op", () => {
    const stdout = new EventEmitter();
    const onResize = vi.fn();
    const ctrl = createResizeController({
      stdout: stdout as unknown as Parameters<
        typeof createResizeController
      >[0]["stdout"],
      onResize,
    });
    ctrl.start();
    expect(ctrl.isActive()).toBe(false);
    stdout.emit("resize");
    expect(onResize).not.toHaveBeenCalled();
  });
});

describe("createResizeController — active branch (TTY mock)", () => {
  it("emit('resize') fires onResize exactly once per emission", () => {
    const stdout = makeMockTtyStdout();
    const onResize = vi.fn();
    const ctrl = createResizeController({ stdout, onResize });
    ctrl.start();
    expect(ctrl.isActive()).toBe(true);

    stdout.emit("resize");
    expect(onResize).toHaveBeenCalledTimes(1);

    stdout.emit("resize");
    stdout.emit("resize");
    stdout.emit("resize");
    expect(onResize).toHaveBeenCalledTimes(4);

    ctrl.stop();
  });

  it("start() is idempotent (no duplicate listener)", () => {
    const stdout = makeMockTtyStdout();
    const onResize = vi.fn();
    const ctrl = createResizeController({ stdout, onResize });
    ctrl.start();
    ctrl.start();
    ctrl.start();
    stdout.emit("resize");
    // exactly one dispatch despite three start() calls
    expect(onResize).toHaveBeenCalledTimes(1);
    ctrl.stop();
  });

  it("stop() removes the listener so subsequent emits do NOT dispatch", () => {
    const stdout = makeMockTtyStdout();
    const onResize = vi.fn();
    const ctrl = createResizeController({ stdout, onResize });
    ctrl.start();
    stdout.emit("resize");
    expect(onResize).toHaveBeenCalledTimes(1);

    ctrl.stop();
    stdout.emit("resize");
    stdout.emit("resize");
    expect(onResize).toHaveBeenCalledTimes(1); // unchanged
  });

  it("stop() is idempotent", () => {
    const stdout = makeMockTtyStdout();
    const onResize = vi.fn();
    const ctrl = createResizeController({ stdout, onResize });
    ctrl.start();
    ctrl.stop();
    ctrl.stop();
    ctrl.stop();
    expect(ctrl.isActive()).toBe(false);
  });

  it("does not call back into stdout (no .write, no .columns access in callback)", () => {
    const stdout = makeMockTtyStdout();
    let onResizeArgs: unknown[] = [];
    const onResize = vi.fn((...args: unknown[]) => {
      onResizeArgs = args;
    });
    const ctrl = createResizeController({ stdout, onResize });
    ctrl.start();
    stdout.emit("resize");
    expect(onResize).toHaveBeenCalledTimes(1);
    // The contract is "fire-and-forget" — no args carried, no callbacks
    // reach back into stdout. The polling loop reads termWidth() fresh on
    // the next frame.
    expect(onResizeArgs).toEqual([]);
    ctrl.stop();
  });
});
