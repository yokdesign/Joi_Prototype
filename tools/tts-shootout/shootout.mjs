#!/usr/bin/env node
/**
 * GAP-07-A — Chinese Emotional TTS Vendor Shootout Harness
 *
 * Operational tooling ONLY. Lives under tools/tts-shootout/. Does
 * NOT import anything from src/**, tests/**, or public/**. Does
 * NOT modify the Joi runtime. Produces local-only artefacts under
 * artifacts/tts-shootout/<vendor>/<run_id>/, which is gitignored.
 *
 * Synthetic-only data governance is enforced by `corpus.json`,
 * which is the only text source this harness reads. No real user
 * data is ever loaded, sent, or written.
 *
 * Secrets are loaded from `.env.tts-shootout` in this directory.
 * Secret values are NEVER printed to stdout, written to JSON, or
 * embedded in audio metadata; after every run the harness sweeps
 * its output directory for substring matches and aborts if any
 * secret value appears.
 *
 * Subcommands:
 *   --help
 *   corpus list
 *   run --vendor <openai|minimax|fish|volcengine>
 *       [--text-ids T01,T02,...] [--dry-run] [--out <dir>]
 *   report --run <vendor>/<run_id>
 *   compare --runs <vendor>/<run_id>,<vendor>/<run_id>,...
 *
 * Exit codes:
 *   0   success
 *   1   user / argv error
 *   2   secret leak detected and aborted
 *   3   harness invariants broken (forbidden import attempted)
 *   4   subcommand failed for a reason that is NOT vendor side
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TOOL_ROOT = __dirname;
const REPO_ROOT = path.resolve(TOOL_ROOT, "..", "..");
const ARTIFACTS_ROOT = path.join(REPO_ROOT, "artifacts", "tts-shootout");
const CORPUS_PATH = path.join(TOOL_ROOT, "corpus.json");
const ENV_FILE = path.join(TOOL_ROOT, ".env.tts-shootout");

const VENDORS = ["openai", "minimax", "fish", "volcengine"];

// -----------------------------------------------------------------
// 0. Harness invariants — fail loud if the file is misused.
// -----------------------------------------------------------------

(function assertHarnessInvariants() {
  const here = TOOL_ROOT.replace(/[\\/]+$/, "");
  if (!here.endsWith(path.join("tools", "tts-shootout"))) {
    console.error(
      "[shootout] Refusing to run: expected to live under tools/tts-shootout/, got: " +
        here,
    );
    process.exit(3);
  }
})();

// -----------------------------------------------------------------
// 1. CLI argv parsing — small, zero-dependency.
// -----------------------------------------------------------------

function parseArgv(argv) {
  const args = { _: [], flags: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      if (eq !== -1) {
        args.flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const next = argv[i + 1];
        if (next === undefined || next.startsWith("--")) {
          args.flags[a.slice(2)] = true;
        } else {
          args.flags[a.slice(2)] = next;
          i++;
        }
      }
    } else {
      args._.push(a);
    }
  }
  return args;
}

// -----------------------------------------------------------------
// 2. .env.tts-shootout loader.
// -----------------------------------------------------------------

async function loadEnvFile() {
  try {
    const raw = await fs.readFile(ENV_FILE, "utf8");
    const env = {};
    for (const lineRaw of raw.split(/\r?\n/)) {
      const line = lineRaw.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      env[key] = val;
    }
    return env;
  } catch (err) {
    if (err && err.code === "ENOENT") return {};
    throw err;
  }
}

function mergeEnv(envFile) {
  const env = { ...process.env };
  for (const k of Object.keys(envFile)) {
    if (env[k] === undefined || env[k] === "") env[k] = envFile[k];
  }
  return env;
}

function collectSecretValues(env) {
  const keys = [
    "OPENROUTER_API_KEY",
    "MINIMAX_API_KEY",
    "MINIMAX_GROUP_ID",
    "FISH_AUDIO_API_KEY",
    "VOLCENGINE_APP_ID",
    "VOLCENGINE_ACCESS_KEY",
  ];
  const out = [];
  for (const k of keys) {
    const v = env[k];
    if (typeof v === "string" && v.length >= 6) out.push(v);
  }
  return out;
}

// -----------------------------------------------------------------
// 3. Corpus loader.
// -----------------------------------------------------------------

async function loadCorpus() {
  const raw = await fs.readFile(CORPUS_PATH, "utf8");
  const obj = JSON.parse(raw);
  if (!obj || !Array.isArray(obj.utterances)) {
    throw new Error("corpus.json is malformed: missing utterances array");
  }
  return obj;
}

// -----------------------------------------------------------------
// 4. Vendor adapter loader (dynamic to keep adapters self-contained).
// -----------------------------------------------------------------

async function loadVendor(name) {
  if (!VENDORS.includes(name)) {
    throw new Error(
      `unknown vendor "${name}"; expected one of: ${VENDORS.join(", ")}`,
    );
  }
  const mod = await import(`./vendors/${name}.mjs`);
  for (const fn of ["getDescriptor", "describeRequest", "synthesize"]) {
    if (typeof mod[fn] !== "function") {
      throw new Error(
        `vendor adapter ${name} is missing export ${fn}; refusing to run`,
      );
    }
  }
  return mod;
}

// -----------------------------------------------------------------
// 5. Output directory bookkeeping.
// -----------------------------------------------------------------

function isoStamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

function shortHashOf(vendorId, runId) {
  return crypto
    .createHash("sha256")
    .update(`${vendorId}::${runId}`)
    .digest("hex")
    .slice(0, 12);
}

async function ensureDir(p) {
  await fs.mkdir(p, { recursive: true });
}

// -----------------------------------------------------------------
// 6. Secret redaction sweep over a directory's contents.
// -----------------------------------------------------------------

async function walk(dir) {
  const out = [];
  async function rec(d) {
    const entries = await fs.readdir(d, { withFileTypes: true });
    for (const e of entries) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) await rec(p);
      else if (e.isFile()) out.push(p);
    }
  }
  await rec(dir);
  return out;
}

async function redactionScan(dir, secrets) {
  if (secrets.length === 0) return { ok: true, hits: [] };
  const files = await walk(dir);
  const hits = [];
  for (const f of files) {
    const buf = await fs.readFile(f);
    const text = buf.toString("binary"); // raw byte view
    for (const s of secrets) {
      if (s.length < 6) continue;
      if (text.includes(s)) {
        hits.push({ file: f, secret_length: s.length });
        break;
      }
    }
  }
  return { ok: hits.length === 0, hits };
}

async function quarantine(file) {
  // Overwrite with zeros then unlink. Keeping a zeroed sentinel
  // would still risk re-leak via a backup tool; deletion is the
  // safer default.
  try {
    const st = await fs.stat(file);
    await fs.writeFile(file, Buffer.alloc(st.size));
  } catch {}
  try {
    await fs.unlink(file);
  } catch {}
}

// -----------------------------------------------------------------
// 7. Subcommand: help.
// -----------------------------------------------------------------

function printHelp() {
  const lines = [
    "tools/tts-shootout/shootout.mjs — Chinese Emotional TTS Vendor Shootout Harness (GAP-07-A)",
    "",
    "Operational tooling. Does not modify the Joi runtime. Does not import src/**.",
    "All audio + metrics are written under artifacts/tts-shootout/ (gitignored).",
    "",
    "Usage:",
    "  node tools/tts-shootout/shootout.mjs --help",
    "  node tools/tts-shootout/shootout.mjs corpus list",
    "  node tools/tts-shootout/shootout.mjs run --vendor <openai|minimax|fish|volcengine>",
    "        [--text-ids T01,T02,...] [--dry-run] [--out <dir>]",
    "  node tools/tts-shootout/shootout.mjs report  --run <vendor>/<run_id>",
    "  node tools/tts-shootout/shootout.mjs compare --runs <vendor>/<run_id>,<vendor>/<run_id>,...",
    "",
    "Flags:",
    "  --dry-run         Print intended request shape; do NOT contact any vendor; do NOT",
    "                    write real audio. metrics.jsonl records status: \"dry_run\".",
    "  --text-ids LIST   Comma-separated utterance ids from corpus.json. Default: all.",
    "  --out DIR         Override the output directory. Default: artifacts/tts-shootout/<vendor>/<run_id>/",
    "",
    "Secrets are read from tools/tts-shootout/.env.tts-shootout (gitignored).",
    "Missing secrets cause status=\"auth_error\" cleanly; the harness never crashes for that.",
    "",
    "See tools/tts-shootout/README.md and tools/tts-shootout/listener-guide.md for full context.",
  ];
  for (const l of lines) console.log(l);
}

// -----------------------------------------------------------------
// 8. Subcommand: corpus list.
// -----------------------------------------------------------------

async function cmdCorpusList() {
  const corpus = await loadCorpus();
  console.log(`# tts-shootout corpus  (version ${corpus.version}, ${corpus.utterances.length} utterances)`);
  console.log(`# emotions: ${corpus.emotion_taxonomy.join(", ")}`);
  console.log("");
  for (const u of corpus.utterances) {
    const sec = u.secondary_emotion ? `+${u.secondary_emotion}` : "";
    console.log(
      `${u.id}  [${u.length_class.padEnd(6)}]  ${u.primary_emotion}${sec}\n    ${u.text}`,
    );
  }
}

// -----------------------------------------------------------------
// 9. Subcommand: run.
// -----------------------------------------------------------------

async function cmdRun(args) {
  const vendorName = args.flags.vendor;
  if (!vendorName) {
    console.error("[run] missing required flag: --vendor");
    return 1;
  }
  const isDryRun = !!args.flags["dry-run"];

  const corpus = await loadCorpus();
  const allIds = corpus.utterances.map((u) => u.id);
  const wanted =
    typeof args.flags["text-ids"] === "string"
      ? String(args.flags["text-ids"])
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : allIds;
  for (const id of wanted) {
    if (!allIds.includes(id)) {
      console.error(`[run] unknown text id: ${id}`);
      return 1;
    }
  }
  const utterances = corpus.utterances.filter((u) => wanted.includes(u.id));

  const envFile = await loadEnvFile();
  const env = mergeEnv(envFile);
  const secretValues = collectSecretValues(env);

  const vendor = await loadVendor(vendorName);
  const descriptor = vendor.getDescriptor(env);

  const runId = isoStamp();
  const outRoot =
    typeof args.flags.out === "string" && args.flags.out
      ? path.resolve(REPO_ROOT, args.flags.out)
      : path.join(ARTIFACTS_ROOT, vendorName, runId);
  const audioRoot = path.join(outRoot, "audio");
  const shortHash = shortHashOf(vendorName, runId);
  const audioBucket = path.join(audioRoot, shortHash);
  await ensureDir(audioBucket);
  await ensureDir(outRoot);

  const metricsPath = path.join(outRoot, "metrics.jsonl");
  const manifestPath = path.join(outRoot, "manifest.json");

  const metricsFh = await fs.open(metricsPath, "w");
  const startedAtIso = new Date().toISOString();
  const records = [];

  console.log(
    `[run] vendor=${vendorName} run_id=${runId} utterances=${utterances.length} dry_run=${isDryRun}`,
  );
  console.log(`[run] out=${path.relative(REPO_ROOT, outRoot)}`);
  if (!descriptor.has_secret && !isDryRun) {
    console.log(
      `[run] descriptor.has_secret=false — every utterance will report status="auth_error" cleanly`,
    );
  }

  for (const u of utterances) {
    const result = await runOne({
      vendor,
      vendorName,
      utterance: u,
      env,
      isDryRun,
      audioBucket,
    });
    const rec = {
      run_id: runId,
      vendor: vendorName,
      text_id: u.id,
      short_hash: shortHash,
      text_length: u.text.length,
      primary_emotion: u.primary_emotion,
      secondary_emotion: u.secondary_emotion ?? null,
      status: result.status,
      error_message: result.error_message,
      ttfa_ms: result.ttfa_ms,
      total_ms: result.total_ms,
      bytes_received: result.bytes_received,
      audio_format: result.audio_format,
      streaming: result.streaming,
      audio_path: result.audio_path
        ? path.relative(REPO_ROOT, result.audio_path)
        : null,
      dry_run: isDryRun,
    };
    records.push(rec);
    await metricsFh.write(JSON.stringify(rec) + "\n");
    console.log(
      `  ${u.id}  ${result.status.padEnd(18)}  ttfa=${
        result.ttfa_ms === null ? "  - " : String(result.ttfa_ms).padStart(4)
      } ms  total=${String(result.total_ms).padStart(5)} ms  ${u.text.slice(0, 24)}`,
    );
  }
  await metricsFh.close();

  // Aggregate metrics for manifest.
  const successCount = records.filter((r) => r.status === "ok").length;
  const dryRunCount = records.filter((r) => r.status === "dry_run").length;
  const authCount = records.filter((r) => r.status === "auth_error").length;
  const otherCount = records.length - successCount - dryRunCount - authCount;
  const ttfas = records
    .filter((r) => typeof r.ttfa_ms === "number")
    .map((r) => r.ttfa_ms)
    .sort((a, b) => a - b);
  const p95 = ttfas.length
    ? ttfas[Math.min(ttfas.length - 1, Math.floor(ttfas.length * 0.95))]
    : null;

  const manifest = {
    schema_version: "1.0",
    purpose: "GAP-07-A Chinese Emotional TTS Vendor Shootout — run manifest",
    run_id: runId,
    started_at: startedAtIso,
    ended_at: new Date().toISOString(),
    vendor: vendorName,
    short_hash: shortHash,
    dry_run: isDryRun,
    corpus_version: corpus.version,
    utterance_count: utterances.length,
    descriptor: {
      ...descriptor,
      // do NOT include base_url with secret query params or auth-bearing headers;
      // base_url here is descriptor-level and contains no key material.
    },
    aggregate: {
      ok: successCount,
      dry_run: dryRunCount,
      auth_error: authCount,
      other_failures: otherCount,
      success_rate: utterances.length
        ? +(successCount / utterances.length).toFixed(4)
        : 0,
      ttfa_p95_ms: p95,
    },
    data_governance: {
      synthetic_only: true,
      no_real_user_data: true,
      no_runtime_integration: true,
      no_training_contribution: true,
    },
    paths: {
      audio_dir: path.relative(REPO_ROOT, audioRoot),
      metrics_jsonl: path.relative(REPO_ROOT, metricsPath),
    },
  };
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));

  // Redaction sweep over the output directory.
  const sweep = await redactionScan(outRoot, secretValues);
  if (!sweep.ok) {
    console.error(
      `[run] SECRET LEAK DETECTED in ${sweep.hits.length} file(s); quarantining and aborting`,
    );
    for (const h of sweep.hits) {
      console.error(`  leak: ${path.relative(REPO_ROOT, h.file)}`);
      await quarantine(h.file);
    }
    return 2;
  }

  console.log(
    `[run] done  ok=${successCount} dry_run=${dryRunCount} auth_error=${authCount} other=${otherCount}  ttfa_p95=${p95 ?? "-"} ms`,
  );
  console.log(`[run] manifest: ${path.relative(REPO_ROOT, manifestPath)}`);
  return 0;
}

async function runOne({ vendor, vendorName, utterance, env, isDryRun, audioBucket }) {
  if (isDryRun) {
    const desc = vendor.describeRequest(utterance, env);
    const placeholderPath = path.join(audioBucket, `${utterance.id}.dryrun.json`);
    await fs.writeFile(
      placeholderPath,
      JSON.stringify(
        {
          dry_run: true,
          vendor: vendorName,
          text_id: utterance.id,
          text: utterance.text,
          request_shape: desc,
        },
        null,
        2,
      ),
    );
    return {
      status: "dry_run",
      error_message: null,
      ttfa_ms: null,
      total_ms: 0,
      bytes_received: 0,
      audio_format: null,
      streaming: false,
      audio_path: placeholderPath,
    };
  }

  const result = await vendor.synthesize(utterance, env, {});
  let audioPath = null;
  if (result.status === "ok" && result.audio_buffer && result.audio_buffer.byteLength > 0) {
    const ext = (result.audio_format ?? "bin").includes("json") ? "json" : result.audio_format;
    audioPath = path.join(audioBucket, `${utterance.id}.${ext}`);
    await fs.writeFile(audioPath, Buffer.from(result.audio_buffer));
  }
  return {
    status: result.status,
    error_message: result.error_message,
    ttfa_ms: result.ttfa_ms,
    total_ms: result.total_ms,
    bytes_received: result.bytes_received,
    audio_format: result.audio_format,
    streaming: result.streaming,
    audio_path: audioPath,
  };
}

// -----------------------------------------------------------------
// 10. Subcommand: report.
// -----------------------------------------------------------------

async function cmdReport(args) {
  const runRef = args.flags.run;
  if (typeof runRef !== "string" || !runRef.includes("/")) {
    console.error("[report] --run must be of the form <vendor>/<run_id>");
    return 1;
  }
  const runDir = path.join(ARTIFACTS_ROOT, runRef);
  const manifestPath = path.join(runDir, "manifest.json");
  const metricsPath = path.join(runDir, "metrics.jsonl");
  const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  const metricsRaw = await fs.readFile(metricsPath, "utf8");
  const rows = metricsRaw
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => JSON.parse(l));

  console.log(`# Report — ${manifest.vendor}/${manifest.run_id}`);
  console.log(`#   started_at: ${manifest.started_at}`);
  console.log(`#   utterances: ${manifest.utterance_count}`);
  console.log(`#   ok=${manifest.aggregate.ok} dry_run=${manifest.aggregate.dry_run} auth_error=${manifest.aggregate.auth_error} other=${manifest.aggregate.other_failures}`);
  console.log(`#   success_rate=${manifest.aggregate.success_rate} ttfa_p95_ms=${manifest.aggregate.ttfa_p95_ms ?? "-"}`);
  console.log("");
  console.log("text_id  status              ttfa_ms  total_ms  bytes   text");
  for (const r of rows) {
    console.log(
      `${r.text_id}      ${r.status.padEnd(18)}  ${
        r.ttfa_ms === null ? "   -  " : String(r.ttfa_ms).padStart(6)
      }   ${String(r.total_ms).padStart(6)}    ${String(r.bytes_received).padStart(5)}   ${rows.find((x) => x.text_id === r.text_id)?.text_id ? "" : ""}${(r.primary_emotion ?? "")}`,
    );
  }
  return 0;
}

// -----------------------------------------------------------------
// 11. Subcommand: compare.
// -----------------------------------------------------------------

async function cmdCompare(args) {
  const runs = typeof args.flags.runs === "string" ? args.flags.runs.split(",").map((s) => s.trim()).filter(Boolean) : [];
  if (runs.length === 0) {
    console.error("[compare] --runs must be a comma-separated list of <vendor>/<run_id>");
    return 1;
  }
  const summaries = [];
  for (const r of runs) {
    const manifestPath = path.join(ARTIFACTS_ROOT, r, "manifest.json");
    try {
      const m = JSON.parse(await fs.readFile(manifestPath, "utf8"));
      summaries.push({ ref: r, m });
    } catch (err) {
      console.error(`[compare] could not load ${manifestPath}: ${err.message}`);
      return 1;
    }
  }
  console.log("# Compare");
  console.log("ref                                  vendor       ok  dry  auth  other  succ%  ttfa_p95");
  for (const s of summaries) {
    const a = s.m.aggregate;
    console.log(
      `${s.ref.padEnd(36)}  ${s.m.vendor.padEnd(10)}  ${String(a.ok).padStart(2)}  ${String(a.dry_run).padStart(3)}  ${String(a.auth_error).padStart(4)}  ${String(a.other_failures).padStart(5)}  ${String((a.success_rate * 100).toFixed(1)).padStart(5)}   ${a.ttfa_p95_ms === null ? "-" : a.ttfa_p95_ms}`,
    );
  }
  return 0;
}

// -----------------------------------------------------------------
// 12. Main entry.
// -----------------------------------------------------------------

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
    printHelp();
    return 0;
  }
  const sub = argv[0];
  const rest = argv.slice(1);
  const args = parseArgv(rest);

  if (sub === "corpus" && args._[0] === "list") return cmdCorpusList();
  if (sub === "run") return cmdRun(args);
  if (sub === "report") return cmdReport(args);
  if (sub === "compare") return cmdCompare(args);

  console.error(`[shootout] unknown subcommand: ${sub}`);
  printHelp();
  return 1;
}

main()
  .then((code) => process.exit(typeof code === "number" ? code : 0))
  .catch((err) => {
    console.error("[shootout] fatal:", err?.stack ?? err);
    process.exit(4);
  });
