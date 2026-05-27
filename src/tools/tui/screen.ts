/**
 * himo-tui Phase 2 + Phase 4A-iv + Phase 4A-v — screen-paint behaviour
 * for the polling loop, plus alternate-screen-buffer lifecycle.
 *
 * Paint modes:
 *   - default (interactive / `tee`-less runs):
 *       Phase 4A-v: btop / htop / vim / less style "smooth redraw"
 *       in-place repaint:
 *         • FIRST paint of a run: `\x1b[2J\x1b[H` (CSI 2J + home) + content
 *           — one-time clear to remove whatever was in the alt buffer
 *           when it was just entered (alt buffer starts blank in practice,
 *           but this is defensive on terminals that pre-populate it).
 *         • EVERY subsequent paint: `\x1b[H` (cursor home) + each line
 *           appended with `\x1b[K` (erase-to-end-of-line, kills the
 *           "leftover tail" when the new line is shorter than the prior
 *           one in the same row) + a trailing `\x1b[J` (erase-from-cursor-
 *           to-end-of-screen, kills the "extra rows" when the new frame
 *           is shorter than the prior one).
 *       The "smooth" effect comes from never blanking the whole screen
 *       between frames — terminals render the new cells over the old
 *       cells in-place, so unchanged regions appear visually static and
 *       only changed regions flicker (each ≤1 character wide). Same
 *       repaint loop btop / htop / fzf use; gives a "data updates in
 *       grid" feel rather than "whole screen blinks then redraws".
 *   - `--no-clear` (test capture / `tee` / CI / Owner audit):
 *       print a horizontal separator line between frames so each frame
 *       remains visible in scrollback. First frame: no leading separator.
 *       This mode is NOT subject to the smooth-redraw rewrite — it is
 *       explicitly intended to accumulate frames in scrollback, which
 *       requires the full content to be emitted every frame.
 *
 * Alt-screen mode (Phase 4A-iv + Phase 4A-v):
 *   - Enabled by `index.ts:main` ONLY when `shouldEnableInteractive(args)`
 *     returns true (TTY both ends, no `--once` / `--max-frames` /
 *     `--no-clear` / `--no-interactive`). Same gate as input / resize
 *     controllers — non-interactive runs never enter the alt buffer, so
 *     `tee` / CI capture stays byte-equivalent to Phase 1/2/3/4A-i/ii/iii.
 *   - `createAltScreenController(...).start()` now bundles TWO ANSI
 *     escapes into a SINGLE write call: `\x1b[?1049h` (alt-buffer enter)
 *     followed immediately by `\x1b[?25l` (hide cursor). Hiding the
 *     cursor while the TUI is active eliminates the "cursor jumps to
 *     home then to end on every paint" micro-flicker — btop / htop /
 *     vim / less all do the same. `.stop()` reverses the pair in the
 *     opposite order: `\x1b[?25h` (show cursor) followed by `\x1b[?1049l`
 *     (alt-buffer exit), so the user's shell prompt comes back with a
 *     normal blinking cursor (htop / btop bundle convention).
 *
 * Either paint mode keeps the READ-ONLY banner as the first line of every
 * frame (the banner string itself is produced by `render.ts`; this module
 * only handles inter-frame transitions, the alt-buffer envelope, and the
 * cursor visibility envelope).
 */

import { termWidth } from "./ansi.js";

const CSI_CLEAR_SCREEN_HOME = "\x1b[2J\x1b[H";
const SEPARATOR_CHAR = "═";

/** Phase 4A-v — cursor-home (CSI H, no params = row 1 col 1). Does NOT
 * blank the screen — combined with per-line `CSI_ERASE_LINE_RIGHT` and
 * a trailing `CSI_ERASE_DISPLAY_BELOW`, this produces the in-place
 * "smooth redraw" used by btop / htop. */
export const CSI_CURSOR_HOME = "\x1b[H";
/** Phase 4A-v — erase from cursor to end of CURRENT LINE (CSI 0K). */
export const CSI_ERASE_LINE_RIGHT = "\x1b[K";
/** Phase 4A-v — erase from cursor to end of DISPLAY (CSI 0J). Used at
 * the very end of a smooth-redraw paint so any leftover rows from a
 * taller previous frame (e.g. an --once-style snapshot followed by a
 * compact help-overlay-collapsed snapshot) are wiped. */
export const CSI_ERASE_DISPLAY_BELOW = "\x1b[J";

/** Phase 4A-iv — DECRQM-paired alt-screen-buffer ANSI sequences. Pure
 * ANSI; supported by xterm, gnome-terminal, macOS Terminal, iTerm2,
 * Windows Terminal, Konsole, tmux/screen, mosh. Zero-dep. */
export const CSI_ALT_BUFFER_ENTER = "\x1b[?1049h";
export const CSI_ALT_BUFFER_EXIT = "\x1b[?1049l";

/** Phase 4A-v — DECTCEM-paired cursor visibility sequences. Bundled
 * with alt-buffer enter / exit by `createAltScreenController` so the
 * cursor is hidden for the lifetime of the interactive TUI session
 * and restored on exit. Same convention as btop / htop / vim / less. */
export const CSI_HIDE_CURSOR = "\x1b[?25l";
export const CSI_SHOW_CURSOR = "\x1b[?25h";

/** Phase 4A-v — composite enter sequence: alt-buffer + hide-cursor. */
export const ALT_SCREEN_ENTER = `${CSI_ALT_BUFFER_ENTER}${CSI_HIDE_CURSOR}`;
/** Phase 4A-v — composite exit sequence: show-cursor + alt-buffer-exit.
 * Order matters: emit show-cursor while the alt buffer is still active
 * so the trailing escape is consumed by the alt buffer's reset, not by
 * whatever was in the main buffer when the user's shell resumes. */
export const ALT_SCREEN_EXIT = `${CSI_SHOW_CURSOR}${CSI_ALT_BUFFER_EXIT}`;

export interface PaintOptions {
  noClear: boolean;
  isFirstFrame: boolean;
  writer: (text: string) => void;
}

/** Phase 4A-v — wrap each logical line with `\x1b[K` (erase-to-EOL) so
 * a shorter new line cannot leave a "tail" from the prior frame on the
 * same row. Lines are split by `\n`; the eraser is appended per line
 * and the original separator is preserved. */
function withPerLineErase(rendered: string): string {
  if (rendered.length === 0) return CSI_ERASE_LINE_RIGHT;
  const parts = rendered.split("\n");
  for (let i = 0; i < parts.length; i++) {
    parts[i] = parts[i] + CSI_ERASE_LINE_RIGHT;
  }
  return parts.join("\n");
}

export function paintFrame(rendered: string, options: PaintOptions): void {
  if (options.noClear) {
    if (!options.isFirstFrame) {
      const sep = SEPARATOR_CHAR.repeat(Math.max(20, termWidth()));
      options.writer(`\n${sep}\n`);
    }
    options.writer(`${rendered}\n`);
    return;
  }
  // Phase 4A-v: smooth-redraw default path. First paint of a session
  // uses CSI 2J (full clear) + home to wipe the alt buffer once; every
  // subsequent paint uses CSI H (cursor home) + per-line CSI K +
  // trailing CSI J — never blanks the screen between frames, so the
  // user sees data updating in-place rather than a full-screen flash.
  if (options.isFirstFrame) {
    options.writer(`${CSI_CLEAR_SCREEN_HOME}${withPerLineErase(rendered)}\n${CSI_ERASE_DISPLAY_BELOW}`);
    return;
  }
  options.writer(`${CSI_CURSOR_HOME}${withPerLineErase(rendered)}\n${CSI_ERASE_DISPLAY_BELOW}`);
}

/** Phase 4A-iv — minimal duck-typed stdout shape required to flip the
 * alt-screen buffer on/off. Tests inject a Writable / capturer with
 * `isTTY = true`; production uses `process.stdout`. */
interface AltScreenStdoutLike {
  isTTY?: boolean;
  write(text: string): unknown;
}

export interface AltScreenControllerOptions {
  /** Defaults to `process.stdout`. */
  stdout?: AltScreenStdoutLike;
}

export interface AltScreenController {
  /** Enter the alt buffer (writes `CSI_ALT_BUFFER_ENTER`). Idempotent. */
  start(): void;
  /** Exit the alt buffer (writes `CSI_ALT_BUFFER_EXIT`). Idempotent.
   * Restores whatever was visible in the main buffer before `start()`. */
  stop(): void;
  /** `true` between a successful `start()` and the next `stop()`. */
  isActive(): boolean;
}

export function createAltScreenController(
  opts: AltScreenControllerOptions = {},
): AltScreenController {
  const stdout =
    opts.stdout ?? (process.stdout as unknown as AltScreenStdoutLike);
  const interactive = stdout.isTTY === true;

  if (!interactive) {
    return {
      start: () => {},
      stop: () => {},
      isActive: () => false,
    };
  }

  let active = false;
  return {
    start: () => {
      if (active) return;
      try {
        // Phase 4A-v: emit alt-buffer-enter + hide-cursor as a SINGLE
        // atomic write. Hiding the cursor while the TUI is active is
        // what removes the "cursor jumps to home then to end on every
        // paint" micro-flicker (btop / htop / vim / less convention).
        stdout.write(ALT_SCREEN_ENTER);
        active = true;
      } catch {
        // best-effort; if the host terminal refuses the escape sequence
        // we stay in the main buffer and `paintFrame` keeps using
        // `\x1b[2J\x1b[H` (degrades to scrollback-accumulating mode,
        // which is the Phase 4A-iii behaviour).
      }
    },
    stop: () => {
      if (!active) return;
      active = false;
      try {
        // Phase 4A-v: show-cursor BEFORE alt-buffer-exit so the trailing
        // escape is consumed by the alt buffer's terminal-mode reset,
        // not by whatever the user's shell happens to render next.
        stdout.write(ALT_SCREEN_EXIT);
      } catch {
        // ignore; index.ts main() also installs a `process.once("exit")`
        // last-resort fallback. If the terminal is stuck, run `stty
        // sane` and / or `reset`.
      }
    },
    isActive: () => active,
  };
}
