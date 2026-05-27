/**
 * himo-tui Phase 4A-ii — raw-mode keystroke handler (zero-dep).
 *
 * Authority: DEC-075 §Lifecycle (Phase 1/2/3/4 pre-declared scope: `src/tools/tui/`
 * landing, zero new dependency, read-only / no POST / no inject / no mutation)
 * + DEC-077 §Phase 4A blueprint (sub-WP `WP-A5-PHASE-4A-ii-INPUT-RESIZE`).
 *
 * Read-only invariants (also enforced by source-grep tests on this file):
 *   - This module sends NOTHING on the wire — no HTTP, no WebSocket, no
 *     stdout side-effect beyond cooked/raw-mode toggling.
 *   - The closed set of hotkeys is { q, r, h, p, Ctrl+C }. Anything else
 *     (ESC, Enter, NUL, arrow keys, function keys, mouse, paste) is
 *     `ignored` and triggers no UI state change.
 *   - The DEC-076 Phase-2 WS mutation-verb closed set does NOT appear as
 *     bytes anywhere in this file (asserted by the WS-verb source-grep
 *     test in `tests/tools/tui/tui.test.ts`). The verbs themselves are
 *     listed only in `tests/tools/tui/tui.test.ts` and in `ws.ts`'s
 *     pre-existing forbidden table.
 *
 * TTY safety:
 *   - `createInputController` returns a NO-OP controller when stdin is
 *     not a TTY OR when `setRawMode` is unavailable (i.e. when the
 *     process is piped / under vitest / in CI). This means importing
 *     this module is always safe even from non-interactive contexts.
 *   - `start()` / `stop()` are idempotent; double-start does not double-
 *     register the listener; double-stop does not throw.
 *   - `stop()` always restores `setRawMode(false)` so the host terminal
 *     returns to cooked mode after the TUI exits. The `index.ts:main`
 *     wrapper also installs a `process.on("exit", cleanup)` last-resort
 *     restore in case the loop throws.
 *
 * Test seam:
 *   - `createInputController({ stdin })` accepts any object that satisfies
 *     `InputStdinLike` (PassThrough + manually-set `isTTY` + mock
 *     `setRawMode` is enough). Unit tests use `node:stream.PassThrough`
 *     plus a mocked `setRawMode` to drive the controller through every
 *     branch without ever touching the real `process.stdin`.
 */

export type InputActionKind = "quit" | "refresh" | "help" | "pause" | "ignored";

export interface InputEvent {
  kind: InputActionKind;
  /** Raw byte that produced this event (kept for tests and diagnostics). */
  byte: number;
}

/** Phase 4A-ii closed hotkey table. `q` / `Q` and `Ctrl+C` (0x03) both quit
 * — under raw-mode `Ctrl+C` is delivered as the byte 0x03 (the kernel no
 * longer auto-translates it to SIGINT), so the controller MUST parse and
 * dispatch it explicitly. Single-byte ASCII only; multibyte UTF-8 / escape
 * sequences fall through to `ignored`. */
export function parseKeyByte(byte: number): InputEvent {
  switch (byte) {
    case 0x03: // Ctrl+C
    case 0x71: // q
    case 0x51: // Q
      return { kind: "quit", byte };
    case 0x72: // r
    case 0x52: // R
      return { kind: "refresh", byte };
    case 0x68: // h
    case 0x48: // H
      return { kind: "help", byte };
    case 0x70: // p
    case 0x50: // P
      return { kind: "pause", byte };
    default:
      return { kind: "ignored", byte };
  }
}

/** Minimal duck-typed shape we need from `process.stdin` (or a PassThrough
 * in tests). Anything broader would couple this module to `tty.ReadStream`
 * and force tests to construct full TTY mocks. */
interface InputStdinLike {
  isTTY?: boolean;
  setRawMode?: (mode: boolean) => unknown;
  resume?: () => unknown;
  pause?: () => unknown;
  on(
    event: "data",
    listener: (chunk: Buffer | string) => void,
  ): unknown;
  off?(
    event: "data",
    listener: (chunk: Buffer | string) => void,
  ): unknown;
  removeListener?(
    event: "data",
    listener: (chunk: Buffer | string) => void,
  ): unknown;
}

export interface InputControllerOptions {
  /** Defaults to `process.stdin`. Tests inject a PassThrough with an
   * `isTTY` field. */
  stdin?: InputStdinLike;
  /** Called once per parsed byte. Ignored events are still delivered so
   * callers can log / count them if they wish (the polling loop simply
   * does nothing for `ignored`). */
  onEvent: (event: InputEvent) => void;
}

export interface InputController {
  /** Enter raw mode and start listening. Idempotent. */
  start(): void;
  /** Stop listening and restore cooked mode. Idempotent. */
  stop(): void;
  /** `true` between a successful `start()` and the next `stop()`. */
  isActive(): boolean;
}

function detachListener(
  stdin: InputStdinLike,
  listener: (chunk: Buffer | string) => void,
): void {
  if (typeof stdin.off === "function") {
    stdin.off("data", listener);
    return;
  }
  if (typeof stdin.removeListener === "function") {
    stdin.removeListener("data", listener);
  }
}

export function createInputController(
  opts: InputControllerOptions,
): InputController {
  const stdin =
    opts.stdin ?? (process.stdin as unknown as InputStdinLike);
  const onEvent = opts.onEvent;

  const interactive =
    stdin.isTTY === true && typeof stdin.setRawMode === "function";

  if (!interactive) {
    return {
      start: () => {},
      stop: () => {},
      isActive: () => false,
    };
  }

  let active = false;
  let listener: ((chunk: Buffer | string) => void) | null = null;

  return {
    start: () => {
      if (active) return;
      try {
        stdin.setRawMode!(true);
      } catch {
        // setRawMode can throw on detached TTYs (e.g. job-controlled
        // background); we degrade to no-op rather than crash the TUI.
        return;
      }
      stdin.resume?.();
      listener = (chunk: Buffer | string) => {
        const buf =
          typeof chunk === "string" ? Buffer.from(chunk, "utf8") : chunk;
        for (let i = 0; i < buf.length; i++) {
          onEvent(parseKeyByte(buf[i]));
        }
      };
      stdin.on("data", listener);
      active = true;
    },
    stop: () => {
      if (!active) return;
      active = false;
      if (listener != null) {
        detachListener(stdin, listener);
        listener = null;
      }
      try {
        stdin.setRawMode!(false);
      } catch {
        // best-effort restore; index.ts main() also installs a
        // process.on("exit", cleanup) fallback so the terminal will
        // still recover even if this throws.
      }
      stdin.pause?.();
    },
    isActive: () => active,
  };
}
