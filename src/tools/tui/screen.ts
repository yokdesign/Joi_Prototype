/**
 * himo-tui Phase 2 — screen-paint behaviour for the polling loop.
 *
 * Two modes:
 *   - default          : ANSI clear-screen + home-cursor (`\x1b[2J\x1b[H`)
 *                        before each frame, so the layout repaints in place.
 *   - `--no-clear`     : print a horizontal separator line between frames so
 *                        each frame remains visible in the scrollback (useful
 *                        for log capture / CI / piping to `tee`). The first
 *                        frame is preceded by NO separator.
 *
 * Either way the READ-ONLY banner is the first line of every frame (the
 * banner string itself is produced by `render.ts`; this module only handles
 * inter-frame transitions).
 */

import { termWidth } from "./ansi.js";

const CSI_CLEAR_SCREEN_HOME = "\x1b[2J\x1b[H";
const SEPARATOR_CHAR = "═";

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
