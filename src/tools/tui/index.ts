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

import { createHttpFetcher } from "./http.js";
import { createMockFetcher } from "./mock.js";
import { runPollLoop } from "./poller.js";
import { WsObserver, createDisabledWsState } from "./ws.js";
import type { CliArgs, WsObserverStateSnapshot } from "./types.js";

const DEFAULT_TARGET = "http://127.0.0.1:8891";
const DEFAULT_LABEL = "himo-kl-joi";
const DEFAULT_INTERVAL_MS = 2000;
const DEFAULT_HISTORY_INTERVAL_MS = 5000;
const DEFAULT_WS_TIMEOUT_MS = 1000;
const DEFAULT_WS_PULL_INTERVAL_MS = 2000;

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
  --help, -h                   Show this message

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

export async function main(argv: readonly string[]): Promise<number> {
  const args = parseArgs(argv);
  if (args.unknownArgs.includes("--help")) {
    process.stdout.write(HELP_TEXT);
    return 0;
  }
  for (const u of args.unknownArgs.filter((a) => a !== "--help")) {
    process.stderr.write(`warn: ignoring unknown flag: ${u}\n`);
  }

  const fetcher = args.mock ? createMockFetcher() : createHttpFetcher(args.target);
  const maxFrames = resolveMaxFrames(args);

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

  try {
    await runPollLoop({ args, fetcher, maxFrames, wsStateProvider });
  } finally {
    if (observer != null) observer.stop();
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
