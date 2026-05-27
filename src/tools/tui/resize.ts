/**
 * himo-tui Phase 4A-ii — terminal resize listener (zero-dep).
 *
 * Authority: DEC-075 §Lifecycle + DEC-077 §Phase 4A blueprint (sub-WP
 * `WP-A5-PHASE-4A-ii-INPUT-RESIZE`).
 *
 * Read-only invariants:
 *   - The listener invokes ONLY the caller-provided `onResize` callback
 *     (which the polling loop wires to `wakeupSignal.wake()`); it does
 *     not call `process.stdout.write`, does not query stdout columns
 *     synchronously inside the callback, and does not call back into
 *     the runtime. The next polling-loop iteration naturally picks up
 *     `termWidth()` via `ansi.ts` at render time.
 *   - The DEC-076 Phase-2 WS mutation-verb closed set does NOT appear
 *     as bytes anywhere in this file (asserted by the WS-verb source-
 *     grep test in `tests/tools/tui/tui.test.ts`).
 *
 * TTY safety:
 *   - `createResizeController` returns a NO-OP controller when stdout
 *     is not a TTY (e.g. piped, under vitest, in CI). Importing this
 *     module is always safe.
 *   - `start()` / `stop()` are idempotent.
 *
 * Test seam:
 *   - `createResizeController({ stdout })` accepts any object with
 *     `on("resize", ...)` + `isTTY` (e.g. a `node:events.EventEmitter`
 *     plus a manual `isTTY = true`). Unit tests drive
 *     `emitter.emit("resize")` to verify dispatch / detach semantics
 *     without ever touching the real `process.stdout`.
 */

interface ResizeStdoutLike {
  isTTY?: boolean;
  on(event: "resize", listener: () => void): unknown;
  off?(event: "resize", listener: () => void): unknown;
  removeListener?(event: "resize", listener: () => void): unknown;
}

export interface ResizeControllerOptions {
  /** Defaults to `process.stdout`. Tests inject an `EventEmitter` with
   * `isTTY: true` to exercise the active branch. */
  stdout?: ResizeStdoutLike;
  /** Called once per `"resize"` event. The polling loop wires this to
   * its wakeup signal so the inter-frame sleeper is interrupted and the
   * next paint picks up the new `termWidth()`. */
  onResize: () => void;
}

export interface ResizeController {
  /** Attach the resize listener. Idempotent. */
  start(): void;
  /** Detach the resize listener. Idempotent. */
  stop(): void;
  /** `true` between a successful `start()` and the next `stop()`. */
  isActive(): boolean;
}

function detachListener(
  stdout: ResizeStdoutLike,
  listener: () => void,
): void {
  if (typeof stdout.off === "function") {
    stdout.off("resize", listener);
    return;
  }
  if (typeof stdout.removeListener === "function") {
    stdout.removeListener("resize", listener);
  }
}

export function createResizeController(
  opts: ResizeControllerOptions,
): ResizeController {
  const stdout =
    opts.stdout ?? (process.stdout as unknown as ResizeStdoutLike);
  const onResize = opts.onResize;
  const interactive = stdout.isTTY === true;

  if (!interactive) {
    return {
      start: () => {},
      stop: () => {},
      isActive: () => false,
    };
  }

  let active = false;
  let listener: (() => void) | null = null;

  return {
    start: () => {
      if (active) return;
      listener = () => onResize();
      stdout.on("resize", listener);
      active = true;
    },
    stop: () => {
      if (!active) return;
      active = false;
      if (listener != null) {
        detachListener(stdout, listener);
        listener = null;
      }
    },
    isActive: () => active,
  };
}
