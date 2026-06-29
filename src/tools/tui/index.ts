/**
 * himo-tui — HIMO Core Runtime Observability Console (Phase 1 + Phase 2)
 *
 * Read-only, zero-new-dependency ANSI console. Authority: DEC-075 (the
 * `src/tools/tui/` landing authorization commit `2c87bb2`); Phase 2 stays
 * within DEC-075's pre-declared scope (same landing dir, same zero-dep,
 * same read-only) per its §Lifecycle — no new DEC is required for Phase 2.
 *
 * Boundaries: no POST / no inject / no mutation; the attestation banner
 * (`READ_ONLY_BANNER` in `./types.js`) is the first printed line of every
 * frame. Only HTTP GET against three pre-existing dev endpoints
 * (`/health`, `/api/dev/roadshow/latest`, `/api/dev/roadshow/history`) is
 * ever issued; no other verb or endpoint exists in this tree.
 *
 * CLI:
 *   tsx src/tools/tui/index.ts --mock --once
 *   tsx src/tools/tui/index.ts --target http://127.0.0.1:8891 --once
 *   tsx src/tools/tui/index.ts --target http://127.0.0.1:8891
 *   tsx src/tools/tui/index.ts --target http://127.0.0.1:8891 \
 *        --interval-ms 1500 --history-interval-ms 5000 --no-clear
 *   tsx src/tools/tui/index.ts --mock --max-frames 2 --interval-ms 200 --no-clear
 *
 * Phase 3 (per DEC-075 §Lifecycle) will introduce WS `debug_snapshot`
 * pull-only.
 */

import { createGlobalObservationProvider } from "./global.js";
import { createHttpFetcher } from "./http.js";
import { createInputController, type InputController } from "./input.js";
import { createMockFetcher } from "./mock.js";
import { createResizeController, type ResizeController } from "./resize.js";
import { createWakeupSignal, runPollLoop, type UiState } from "./poller.js";
import {
  createAltScreenController,
  type AltScreenController,
} from "./screen.js";
import { WsObserver, createDisabledWsState } from "./ws.js";
import type { CliArgs, WsObserverStateSnapshot } from "./types.js";

const DEFAULT_TARGET = "http://127.0.0.1:8891";
const DEFAULT_LABEL = "himo-kl-joi";
const DEFAULT_INTERVAL_MS = 2000;
const DEFAULT_HISTORY_INTERVAL_MS = 5000;
const DEFAULT_WS_TIMEOUT_MS = 1000;
const DEFAULT_WS_PULL_INTERVAL_MS = 2000;
const DEFAULT_PROFILE = "core";
const DEFAULT_OPC_HOST = "joi-opc-4x4090";
const DEFAULT_GEMMA_URL = "http://127.0.0.1:18088/v1";
const DEFAULT_LATENCY_WINDOW = 24;
const DEFAULT_PROBE_TIMEOUT_MS = 2000;

export function parseArgs(argv: readonly string[]): CliArgs {
  const args: CliArgs = {
    target: DEFAULT_TARGET,
    label: DEFAULT_LABEL,
    once: false,
    mock: false,
    intervalMs: DEFAULT_INTERVAL_MS,
    historyIntervalMs: DEFAULT_HISTORY_INTERVAL_MS,
    noClear: false,
    maxFrames: null,
    ws: null,
    wsTimeoutMs: DEFAULT_WS_TIMEOUT_MS,
    wsSessionId: null,
    wsPullIntervalMs: DEFAULT_WS_PULL_INTERVAL_MS,
    noInteractive: false,
    noColor: false,
    color: false,
    profile: DEFAULT_PROFILE,
    opcHost: DEFAULT_OPC_HOST,
    gemmaUrl: DEFAULT_GEMMA_URL,
    ttsUrl: null,
    asrUrl: null,
    publicUrl: null,
    latencyWindow: DEFAULT_LATENCY_WINDOW,
    probeTimeoutMs: DEFAULT_PROBE_TIMEOUT_MS,
    unknownArgs: [],
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === "--target") {
      const v = argv[++i];
      if (typeof v === "string" && v.length > 0) args.target = v;
    } else if (flag === "--label") {
      const v = argv[++i];
      if (typeof v === "string" && v.length > 0) args.label = v;
    } else if (flag === "--once") {
      args.once = true;
    } else if (flag === "--mock") {
      args.mock = true;
    } else if (flag === "--interval-ms") {
      const v = argv[++i];
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) args.intervalMs = Math.floor(n);
    } else if (flag === "--history-interval-ms") {
      const v = argv[++i];
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) args.historyIntervalMs = Math.floor(n);
    } else if (flag === "--no-clear") {
      args.noClear = true;
    } else if (flag === "--max-frames") {
      const v = argv[++i];
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) args.maxFrames = Math.floor(n);
    } else if (flag === "--ws") {
      const v = argv[++i];
      if (typeof v === "string" && v.length > 0) args.ws = v;
    } else if (flag === "--ws-timeout-ms") {
      const v = argv[++i];
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) args.wsTimeoutMs = Math.floor(n);
    } else if (flag === "--ws-session-id") {
      const v = argv[++i];
      if (typeof v === "string" && v.length > 0) args.wsSessionId = v;
    } else if (flag === "--ws-pull-interval-ms") {
      const v = argv[++i];
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) args.wsPullIntervalMs = Math.floor(n);
    } else if (flag === "--profile") {
      const v = argv[++i];
      if (v === "core" || v === "himo-opc" || v === "docs-only") {
        args.profile = v;
      } else if (typeof v === "string") {
        args.unknownArgs.push(`--profile=${v}`);
      }
    } else if (flag === "--opc-host") {
      const v = argv[++i];
      if (typeof v === "string" && v.length > 0) args.opcHost = v;
    } else if (flag === "--gemma-url") {
      const v = argv[++i];
      if (typeof v === "string" && v.length > 0) args.gemmaUrl = v;
    } else if (flag === "--tts-url") {
      const v = argv[++i];
      if (typeof v === "string" && v.length > 0) args.ttsUrl = v;
    } else if (flag === "--asr-url") {
      const v = argv[++i];
      if (typeof v === "string" && v.length > 0) args.asrUrl = v;
    } else if (flag === "--public-url") {
      const v = argv[++i];
      if (typeof v === "string" && v.length > 0) args.publicUrl = v;
    } else if (flag === "--latency-window") {
      const v = argv[++i];
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) args.latencyWindow = Math.floor(n);
    } else if (flag === "--probe-timeout-ms") {
      const v = argv[++i];
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) args.probeTimeoutMs = Math.floor(n);
    } else if (flag === "--no-interactive") {
      args.noInteractive = true;
    } else if (flag === "--no-color") {
      args.noColor = true;
      args.color = false;
    } else if (flag === "--color") {
      args.color = true;
      args.noColor = false;
    } else if (flag === "--help" || flag === "-h") {
      args.unknownArgs.push("--help");
    } else if (flag != null) {
      args.unknownArgs.push(flag);
    }
  }
  return args;
}

/** Resolve the effective frame cap that `runPollLoop` should obey. Returns
 * `null` to mean "run until Ctrl+C". `--once` forces 1 frame; otherwise
 * `--max-frames` (if provided) wins; otherwise unlimited. */
export function resolveMaxFrames(args: CliArgs): number | null {
  if (args.once) return 1;
  if (args.maxFrames != null) return args.maxFrames;
  return null;
}

const HELP_TEXT = `himo-tui Phase 2 — read-only HIMO Core Runtime observability console

Usage:
  tsx src/tools/tui/index.ts [--target <url>] [--label <name>]
                             [--once] [--mock]
                             [--interval-ms <n>]
                             [--history-interval-ms <n>]
                             [--no-clear]
                             [--max-frames <n>]
                             [--ws <url>]
                             [--ws-timeout-ms <n>]
                             [--ws-session-id <id>]
                             [--ws-pull-interval-ms <n>]
                             [--profile core|himo-opc|docs-only]
                             [--opc-host <ssh-alias>]
                             [--gemma-url <url>]
                             [--tts-url <url>]
                             [--asr-url <url>]
                             [--public-url <url>]
                             [--latency-window <n>]
                             [--probe-timeout-ms <n>]

Flags:
  --target <url>               HIMO Core Runtime base URL (default ${DEFAULT_TARGET})
  --label  <name>              Human label for the TopBar (default ${DEFAULT_LABEL})
  --once                       Single-shot snapshot then exit
  --mock                       Use static fixtures; no network access at all
  --interval-ms <n>            Polling cadence for health + latest (default ${DEFAULT_INTERVAL_MS} ms)
  --history-interval-ms <n>    Independent polling cadence for history (default ${DEFAULT_HISTORY_INTERVAL_MS} ms)
  --no-clear                   Do not clear the screen between frames (print separator instead)
  --max-frames <n>             Test/CI only: exit after n frames
  --ws <url>                   Connect a read-only WebSocket observer (passive listen by default)
  --ws-timeout-ms <n>          First-event wait under --once (default ${DEFAULT_WS_TIMEOUT_MS} ms)
  --ws-session-id <id>         Enable pull-mode: send debug_snapshot (read-only) for this sessionId
  --ws-pull-interval-ms <n>    Pull-mode cadence (default ${DEFAULT_WS_PULL_INTERVAL_MS} ms)
  --no-interactive             Skip raw-mode keystroke / resize handling even on TTY
  --no-color                   Suppress ANSI color (equivalent to NO_COLOR=1); box drawing kept
  --color                      Force ANSI color (sets FORCE_COLOR=1 and clears NO_COLOR)
  --profile <name>             core (default), himo-opc, or docs-only
  --opc-host <ssh-alias>       Read-only OPC SSH alias (default ${DEFAULT_OPC_HOST})
  --gemma-url <url>            Gemma OpenAI-compatible base URL (default ${DEFAULT_GEMMA_URL})
  --tts-url <url>              Optional TTS health base URL
  --asr-url <url>              Optional ASR health base URL
  --public-url <url>           Optional public proxy base URL
  --latency-window <n>         Rolling latency sample window (default ${DEFAULT_LATENCY_WINDOW})
  --probe-timeout-ms <n>       Per-probe timeout (default ${DEFAULT_PROBE_TIMEOUT_MS} ms)
  --help, -h                   Show this message

Phase 4A-ii hotkeys (active only when both stdin AND stdout are TTYs and
neither --once / --max-frames / --no-clear / --no-interactive is in effect):
  q            quit (also Ctrl+C)
  r            refresh now (cancel current sleep)
  h            toggle help overlay
  p            pause / resume polling (no mutation; stats / fetch suspended)

Phase 3 boundaries (per DEC-075 §Lifecycle):
  - read-only: only HTTP GET, plus at most ONE outgoing WS verb
    (debug_snapshot), and only when --ws-session-id is supplied
    (opt-in pull-mode).
  - zero new npm dependency; uses the existing 'ws' dep + Node built-ins.
  - the allowed-outgoing WS verb whitelist is closed and one-element; the
    list of legacy mutation verbs that MUST NOT be sent lives in the test
    suite's mutation-grep section (see tests/tools/tui/tui.test.ts).
  - no roadshow signal injection; no runtime restart; no mutation hotkey.
`;

/** Phase 4A-ii — decide whether to install raw-mode input + resize.
 *
 * Default is ON, but the gate falls back to OFF for every situation
 * where interactive raw mode would be wrong or unsafe:
 *   - stdin or stdout is not a TTY (piped / vitest / CI / `tee`)
 *   - `--once`               — single-shot has no time for input
 *   - `--max-frames` set     — test mode
 *   - `--no-clear`           — scrollback-friendly capture mode
 *   - `--no-interactive`     — explicit owner opt-out
 *   - `setRawMode` is absent on stdin (defensive; non-`tty.ReadStream`)
 *
 * In every other case (default `tsx src/tools/tui/index.ts --target ...`
 * inside a real terminal) interactive is enabled. */
export function shouldEnableInteractive(args: CliArgs): boolean {
  if (args.noInteractive) return false;
  if (args.once) return false;
  if (args.maxFrames != null) return false;
  if (args.noClear) return false;
  const stdin = process.stdin as unknown as {
    isTTY?: boolean;
    setRawMode?: unknown;
  };
  const stdout = process.stdout as unknown as { isTTY?: boolean };
  if (stdin.isTTY !== true) return false;
  if (stdout.isTTY !== true) return false;
  if (typeof stdin.setRawMode !== "function") return false;
  return true;
}

export async function main(argv: readonly string[]): Promise<number> {
  const args = parseArgs(argv);
  if (args.unknownArgs.includes("--help")) {
    process.stdout.write(HELP_TEXT);
    return 0;
  }
  for (const u of args.unknownArgs.filter((a) => a !== "--help")) {
    process.stderr.write(`warn: ignoring unknown flag: ${u}\n`);
  }

  // Phase 4A-v: --color / --no-color are mutually exclusive CLI-level
  // overrides for the environment-driven color gate in ansi.ts.
  if (args.color) {
    delete process.env.NO_COLOR;
    process.env.FORCE_COLOR = "1";
  }
  if (args.noColor) {
    process.env.NO_COLOR = "1";
    delete process.env.FORCE_COLOR;
  }

  const fetcher =
    args.mock || args.profile === "docs-only"
      ? createMockFetcher()
      : createHttpFetcher(args.target);
  const maxFrames = resolveMaxFrames(args);
  const globalFrameProvider = createGlobalObservationProvider(args);

  // Phase 3: lazily attach a read-only WebSocket observer. `--mock` ignores
  // `--ws` because mock mode is supposed to make zero network calls.
  let observer: WsObserver | null = null;
  let wsStateProvider:
    | (() => WsObserverStateSnapshot | null)
    | undefined;
  if (args.ws != null && !args.mock) {
    observer = new WsObserver({
      url: args.ws,
      sessionId: args.wsSessionId,
      pullIntervalMs: args.wsPullIntervalMs,
      connectTimeoutMs: args.wsTimeoutMs,
    });
    observer.start();
    if (args.once) {
      await observer.waitForFirstEvent(args.wsTimeoutMs);
    }
    wsStateProvider = () => (observer != null ? observer.getState() : null);
  } else if (args.ws != null && args.mock) {
    const disabled = createDisabledWsState();
    wsStateProvider = () => disabled;
  }

  // Phase 4A-ii — install raw-mode keystroke + resize handlers when the
  // interactive gate accepts. `uiState` is shared mutable state: input
  // events flip its flags, the polling loop reads them. `wakeup`
  // interrupts the inter-frame sleeper so the next iteration runs
  // immediately on keystroke / resize.
  const uiState: UiState = {
    paused: false,
    showHelp: false,
    shouldQuit: false,
  };
  const wakeup = createWakeupSignal();
  let inputCtrl: InputController = createInputController({ onEvent: () => {} });
  let resizeCtrl: ResizeController = createResizeController({ onResize: () => {} });
  let altScreenCtrl: AltScreenController = createAltScreenController();
  if (shouldEnableInteractive(args)) {
    // Enter alt-screen buffer FIRST, before any paint happens, so frame 0
    // lands inside the scratch buffer and the user's shell history /
    // prompt stays intact in the main buffer until cleanup.
    altScreenCtrl = createAltScreenController();
    altScreenCtrl.start();

    inputCtrl = createInputController({
      onEvent(ev) {
        switch (ev.kind) {
          case "quit":
            uiState.shouldQuit = true;
            break;
          case "refresh":
            // No state change — the wake() below cuts the sleep short.
            break;
          case "help":
            uiState.showHelp = !uiState.showHelp;
            break;
          case "pause":
            uiState.paused = !uiState.paused;
            break;
          case "ignored":
            return;
        }
        wakeup.wake();
      },
    });
    resizeCtrl = createResizeController({ onResize: () => wakeup.wake() });
    inputCtrl.start();
    resizeCtrl.start();
  }

  let cleanupInvoked = false;
  const cleanup = (): void => {
    if (cleanupInvoked) return;
    cleanupInvoked = true;
    // Order matters:
    //   1) Exit alt-screen buffer FIRST. The exit ANSI sequence
    //      (`\x1b[?1049l`) is still controlled by us while raw mode is
    //      on, so its bytes go to stdout cleanly. If we did this AFTER
    //      `setRawMode(false)`, a fast shell could conceivably consume
    //      the bytes before the terminal interprets them.
    //   2) Then stop the input controller, which calls
    //      `setRawMode(false)` and returns stdin to cooked mode.
    //   3) Then detach the resize listener (independent; safe in any
    //      order).
    //   4) Finally stop the WS observer (Phase 3 ownership).
    try {
      altScreenCtrl.stop();
    } catch {
      // best-effort alt-buffer exit; if it fails, the user may need to
      // run `stty sane` and / or `reset` to recover their shell.
    }
    try {
      inputCtrl.stop();
    } catch {
      // best-effort raw-mode restore; the `process.once("exit")` below is the
      // last-resort fallback. If the terminal is stuck, run `stty sane`.
    }
    try {
      resizeCtrl.stop();
    } catch {
      // ignore
    }
    if (observer != null) {
      try {
        observer.stop();
      } catch {
        // ignore
      }
    }
  };
  process.once("exit", cleanup);

  try {
    await runPollLoop({
      args,
      fetcher,
      maxFrames,
      wsStateProvider,
      globalFrameProvider,
      uiState,
      waitForWake: () => wakeup.waitForWake(),
    });
  } finally {
    cleanup();
  }
  return 0;
}

const isDirectInvocation = (() => {
  try {
    return import.meta.url === `file://${process.argv[1]}`;
  } catch {
    return false;
  }
})();

if (isDirectInvocation) {
  main(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      process.stderr.write(`read-only error: ${msg}\n`);
      process.exit(0);
    });
}
