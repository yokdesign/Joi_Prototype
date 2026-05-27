/**
 * himo-tui Phase 2 + Phase 4A-iv — screen-paint behaviour for the polling
 * loop, plus alternate-screen-buffer lifecycle.
 *
 * Paint modes:
 *   - default          : ANSI clear-screen + home-cursor (`\x1b[2J\x1b[H`)
 *                        before each frame, so the layout repaints in place.
 *                        Inside the alternate screen buffer this also avoids
 *                        scrollback accumulation (the alt buffer has none).
 *   - `--no-clear`     : print a horizontal separator line between frames so
 *                        each frame remains visible in the scrollback (useful
 *                        for log capture / CI / piping to `tee`). The first
 *                        frame is preceded by NO separator.
 *
 * Alt-screen mode (Phase 4A-iv):
 *   - Enabled by `index.ts:main` ONLY when `shouldEnableInteractive(args)`
 *     also returns true (TTY both ends, no `--once` / `--max-frames` /
 *     `--no-clear` / `--no-interactive`). This is the same gate used for
 *     the input / resize controllers — non-interactive runs never enter
 *     the alt buffer, so `tee` and CI capture behaviour stay byte-equivalent
 *     to Phase 1/2/3/4A-i/ii/iii.
 *   - `createAltScreenController(...)` writes `\x1b[?1049h` on `start()`
 *     and `\x1b[?1049l` on `stop()`. Both calls are idempotent; the host
 *     terminal restores the main buffer (with the user's prior shell
 *     history / prompt intact) when `stop()` fires, exactly the same way
 *     `htop` / `btop` / `vim` / `less` / `man` do.
 *
 * Either paint mode keeps the READ-ONLY banner as the first line of every
 * frame (the banner string itself is produced by `render.ts`; this module
 * only handles inter-frame transitions and the alt-buffer envelope).
 */

import { termWidth } from "./ansi.js";

const CSI_CLEAR_SCREEN_HOME = "\x1b[2J\x1b[H";
const SEPARATOR_CHAR = "═";

/** Phase 4A-iv — DECRQM-paired alt-screen-buffer ANSI sequences. Pure
 * ANSI; supported by xterm, gnome-terminal, macOS Terminal, iTerm2,
 * Windows Terminal, Konsole, tmux/screen, mosh. Zero-dep. */
export const CSI_ALT_BUFFER_ENTER = "\x1b[?1049h";
export const CSI_ALT_BUFFER_EXIT = "\x1b[?1049l";

export interface PaintOptions {
  noClear: boolean;
  isFirstFrame: boolean;
  writer: (text: string) => void;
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
  options.writer(`${CSI_CLEAR_SCREEN_HOME}${rendered}\n`);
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
        stdout.write(CSI_ALT_BUFFER_ENTER);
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
        stdout.write(CSI_ALT_BUFFER_EXIT);
      } catch {
        // ignore; index.ts main() also installs a `process.once("exit")`
        // last-resort fallback. If the terminal is stuck, run `stty
        // sane` and / or `reset`.
      }
    },
    isActive: () => active,
  };
}
