/**
 * himo-tui — HIMO Core Runtime Observability Console (Phase 1)
 *
 * Read-only, zero-new-dependency ANSI prototype that prints a single
 * snapshot of HIMO Core Runtime state. Authority: DEC-075 (the
 * `src/tools/tui/` landing authorization commit `2c87bb2`). Boundaries:
 * no POST / no inject / no mutation; the attestation banner is the
 * first printed line on every run (see `READ_ONLY_BANNER` in
 * `./types.js`).
 *
 * CLI:
 *   tsx src/tools/tui/index.ts --mock --once
 *   tsx src/tools/tui/index.ts --target http://127.0.0.1:8891 --once
 *
 * Phase 1 hard-locks single-shot rendering even when `--once` is omitted
 * (a stderr warning is emitted). Polling, hot-keys, and the WS
 * `debug_snapshot` pull arrive in Phase 2 / Phase 3 (per DEC-075
 * §Lifecycle).
 */

import { fileURLToPath } from "node:url";

import { getJson } from "./http.js";
import { buildMockSnapshot } from "./mock.js";
import { renderSnapshot } from "./render.js";
import {
  HISTORY_CAP_DEFAULT,
  type CliArgs,
  type HealthResponse,
  type HistoryResponse,
  type LatestResponse,
  type Snapshot,
} from "./types.js";

const DEFAULT_TARGET = "http://127.0.0.1:8891";
const DEFAULT_LABEL = "himo-kl-joi";

export function parseArgs(argv: readonly string[]): CliArgs {
  const args: CliArgs = {
    target: DEFAULT_TARGET,
    label: DEFAULT_LABEL,
    once: false,
    mock: false,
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
    } else if (flag === "--help" || flag === "-h") {
      args.unknownArgs.push("--help");
    } else if (flag != null) {
      args.unknownArgs.push(flag);
    }
  }
  return args;
}

export async function buildSnapshotFromHttp(args: CliArgs): Promise<Snapshot> {
  const t0 = Date.now();
  const [health, latest, history] = await Promise.all([
    getJson<HealthResponse>(args.target, "/health"),
    getJson<LatestResponse>(args.target, "/api/dev/roadshow/latest"),
    getJson<HistoryResponse>(args.target, "/api/dev/roadshow/history"),
  ]);
  const latencyLastMs = Date.now() - t0;
  return {
    target: args.target,
    label: args.label,
    capturedAtMs: Date.now(),
    source: "http",
    health,
    latest,
    history,
    historyCap: HISTORY_CAP_DEFAULT,
    latencyLastMs,
  };
}

const HELP_TEXT = `himo-tui Phase 1 — read-only HIMO Core Runtime observability console

Usage:
  tsx src/tools/tui/index.ts [--target <url>] [--label <name>] [--once] [--mock]

Flags:
  --target <url>   HIMO Core Runtime base URL (default ${DEFAULT_TARGET})
  --label  <name>  Human label for the TopBar (default ${DEFAULT_LABEL})
  --once           Single-shot snapshot then exit (Phase 1 default behaviour)
  --mock           Use static fixtures; no network access at all
  --help, -h       Show this message

Phase 1 boundaries (per DEC-075):
  - read-only: only HTTP GET; no POST / PUT / DELETE / PATCH
  - zero new npm dependency; uses only Node built-ins, tsx, typescript
  - no roadshow signal injection; no runtime restart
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
  if (!args.once) {
    process.stderr.write(
      "warn: --once not specified; Phase 1 only supports single-shot rendering. Polling arrives in Phase 2 (per DEC-075).\n",
    );
  }

  const snapshot = args.mock
    ? buildMockSnapshot({ target: args.target, label: args.label })
    : await buildSnapshotFromHttp(args);

  process.stdout.write(renderSnapshot(snapshot) + "\n");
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
