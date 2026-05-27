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
 * sequences fall through to `ignored`.
 *
 * IMPORTANT: callers MUST NOT pass raw bytes from inside a terminal
 * escape sequence (e.g. `ESC [ ? 25 h` terminator `h`). Terminal init /
 * status sequences contain `h` / `p` / `r` / `H` / `P` / `R` as common
 * terminators, which would otherwise spuriously trigger HELP / PAUSE /
 * REFRESH / QUIT. The `createInputController` listener strips
 * everything from the first `0x1B` (ESC) onward before invoking
 * `parseKeyByte`; this function itself is intentionally state-free and
 * has no way to detect that context on its own. */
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
        // Real-TTY safety (Phase 4A-ii hotfix): a chunk that contains
        // the ESC byte (0x1B) is a terminal escape sequence — cursor
        // key (`ESC [ A/B/C/D`), function key, mouse event
        // (`ESC [ < ... M`), bracketed paste (`ESC [ 200~`), CPR
        // response (`ESC [ <row> ; <col> R`), terminal-init queries
        // (`ESC [ ? 25 h`, `ESC [ ? 1049 h`, ...), and similar.
        //
        // Many such sequences terminate in `h` / `H` / `p` / `P` /
        // `r` / `R` (CSI final bytes 0x40–0x7E), which our hotkey
        // table interprets as HELP / PAUSE / REFRESH. Without this
        // guard, an SSH terminal that sends `ESC [ ? 25 h` (show
        // cursor) at startup would immediately toggle HELP and wake
        // the polling loop; many terminals additionally send status-
        // query responses periodically, producing a tight wake() loop
        // that prevents the renderer from painting a full frame.
        //
        // Strategy: process bytes BEFORE the first ESC normally, then
        // emit a single `ignored` event for the rest of the chunk and
        // discard the remaining bytes. This loses no real human
        // keystrokes — kernel pty drivers deliver each single key
        // press as a 1-byte chunk; multi-byte chunks containing ESC
        // are categorically machine-generated control traffic.
        const escIdx = buf.indexOf(0x1b);
        const cleanLen = escIdx === -1 ? buf.length : escIdx;
        for (let i = 0; i < cleanLen; i++) {
          onEvent(parseKeyByte(buf[i]));
        }
        if (escIdx !== -1) {
          onEvent({ kind: "ignored", byte: 0x1b });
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
