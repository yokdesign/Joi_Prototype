#!/usr/bin/env node
// SPDX-License-Identifier: UNLICENSED
//
// Apple Bridge Minimal Emitter (Work Package C5-B).
//
// Demo-only Node.js CLI that emits structured RoadshowSignal v1 envelopes
// to the local Joi VPS via the DEC-063 HTTP ingest bridge. Intended to run
// on a MacBook Pro behind an SSH tunnel pointing at the VPS during the
// scripted roadshow demo.
//
// This emitter is a "specified consumer" of the DEC-063 endpoint contract
// (Doc 43 v0.2 §9.A). It does NOT extend the server contract. It does NOT
// reshape the RoadshowSignal v1 schema. It only ships structured, low-
// dimensional, closed-enum metadata that the operator picked manually.
//
// Hard non-claims:
//   - No real sensor surface is opened.
//   - No microphone API is used. No camera API is used.
//   - No Apple platform framework is loaded.
//   - No vendor / LLM SDK is loaded; no model API endpoint is contacted.
//   - No disk write outside stdout. No telemetry.
//   - Does NOT modify HIMO Core Runtime, Debug Console, WebSocket
//     protocol, ServerMessage envelope, or the Unity-facing contract.
//
// Cross-references:
//   - DEC-062 / Doc 43 §3 — RoadshowSignal v1 contract.
//   - DEC-063 / Doc 43 v0.2 §9.A — HTTP ingest bridge.
//   - Doc 44 — Roadshow Demo Runbook + Apple Bridge Preflight Checklist.
//   - .cursor/rules/dashboard-design-skill.mdc — Presence Console rule.

import { readFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { createInterface } from "node:readline";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Buffer } from "node:buffer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ── DEC-063 endpoint contract (Doc 43 v0.2 §9.A) ─────────────────────────

const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_PORT = 7777;
const DEFAULT_SCHEME = "http";
const DEFAULT_TIMEOUT_MS = 5000;

const ENDPOINT_SIGNAL = "/api/dev/roadshow/signal";
const ENDPOINT_LATEST = "/api/dev/roadshow/latest";
const ENDPOINT_HISTORY = "/api/dev/roadshow/history";

const MAX_BODY_BYTES = 8 * 1024;

const SOURCE_TOKEN = "apple_bridge";

// ── Closed enums (mirror src/roadshow/roadshowSignalTypes.ts) ────────────

const ENUM_PROXIMITY = ["near", "normal", "far", "absent", "unknown"];
const ENUM_GAZE = ["toward_screen", "away", "unknown"];
const ENUM_POSTURE = ["leaning_in", "neutral", "leaning_back", "unknown"];
const ENUM_SPEECH_PACE = ["slow", "normal", "fast", "interrupted", "unknown"];
const ENUM_VOICE_ENERGY = ["low", "normal", "high", "unknown"];
const ENUM_SILENCE = ["none", "short", "long"];
const ENUM_INTERACTION_STATE = [
  "calm",
  "low",
  "anxious",
  "angry",
  "fragile",
  "seeking_closeness",
  "boundary",
];

const SCENARIO_SLUGS = [
  "approach_screen",
  "long_silence",
  "fast_speech",
  "fragile_memory",
  "leaving_frame",
];

const KNOWN_FLAGS = new Set([
  "help",
  "host",
  "port",
  "scheme",
  "session",
  "turn",
  "timeout-ms",
  "dry-run",
]);

// ── Defence-in-depth allowlist (Doc 43 §4 reverse gate) ──────────────────
//
// The server validator (validateRoadshowSignal) rejects any unknown key
// BEFORE schema validation. To make this emitter defend against accidental
// over-share at the *client side*, we build payloads from an allowlist of
// permitted keys. Any key outside this set never reaches the wire. This is
// the structural complement of the server-side Doc 43 §4 forbidden-key
// gate; intentionally implemented as a positive allowlist so that this
// source file itself does not embed any of the forbidden multimodal-content
// identifier strings.

const ALLOWED_BODY_KEYS = new Set([
  "source",
  "timestampMs",
  "sessionId",
  "turnId",
  "proximity",
  "gaze",
  "posture",
  "speechPace",
  "voiceEnergy",
  "silence",
  "interactionState",
  "confidence",
]);

// ── Tiny argv parser (zero dependencies) ─────────────────────────────────

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok === "--help" || tok === "-h") {
      flags.help = true;
      continue;
    }
    if (tok.startsWith("--")) {
      const key = tok.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
      continue;
    }
    positional.push(tok);
  }
  return { positional, flags };
}

function buildOptsFromFlags(flags) {
  const portRaw = flags.port ?? DEFAULT_PORT;
  const port = typeof portRaw === "number" ? portRaw : parseInt(String(portRaw), 10);
  const timeoutRaw = flags["timeout-ms"] ?? DEFAULT_TIMEOUT_MS;
  const timeoutMs =
    typeof timeoutRaw === "number"
      ? timeoutRaw
      : parseInt(String(timeoutRaw), 10);
  return {
    host: String(flags.host ?? DEFAULT_HOST),
    port: Number.isFinite(port) ? port : DEFAULT_PORT,
    scheme: String(flags.scheme ?? DEFAULT_SCHEME).toLowerCase(),
    sessionId: typeof flags.session === "string" ? flags.session : undefined,
    turnId: typeof flags.turn === "string" ? flags.turn : undefined,
    timeoutMs: Number.isFinite(timeoutMs) ? timeoutMs : DEFAULT_TIMEOUT_MS,
  };
}

function targetLabel(opts) {
  return `${opts.scheme}://${opts.host}:${opts.port}`;
}

function findUnknownFlags(flags) {
  return Object.keys(flags).filter((flag) => !KNOWN_FLAGS.has(flag));
}

function validateFlagUsage(command, flags) {
  const unknown = findUnknownFlags(flags);
  if (unknown.length > 0) {
    return `unknown option(s): ${unknown.map((f) => `--${f}`).join(", ")}`;
  }
  if (flags["dry-run"] && command !== "send") {
    return "--dry-run is only valid with `send <scenario>`; use `validate <scenario>` for no-network validation";
  }
  return null;
}

// ── Scenario loading ─────────────────────────────────────────────────────

let _scenariosCache = null;

function loadScenarios() {
  if (_scenariosCache) return _scenariosCache;
  const path = resolve(__dirname, "scenarios.json");
  let raw;
  try {
    raw = readFileSync(path, "utf8");
  } catch (err) {
    throw new Error(
      `cannot read scenarios.json at ${path}: ${err.message ?? err}`,
    );
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`scenarios.json is not valid JSON: ${err.message ?? err}`);
  }
  if (!parsed || typeof parsed !== "object" || !parsed.scenarios) {
    throw new Error("scenarios.json missing top-level `scenarios` map");
  }
  for (const slug of SCENARIO_SLUGS) {
    if (!parsed.scenarios[slug]) {
      throw new Error(`scenarios.json missing scenario "${slug}"`);
    }
  }
  _scenariosCache = parsed;
  return parsed;
}

// ── Body builder + validator (client-side defence in depth) ──────────────

function buildBody(slug, presetFields, opts) {
  const body = {
    source: SOURCE_TOKEN,
    timestampMs: Date.now(),
  };
  if (opts.sessionId) body.sessionId = opts.sessionId;
  if (opts.turnId) body.turnId = opts.turnId;
  for (const key of Object.keys(presetFields)) {
    if (!ALLOWED_BODY_KEYS.has(key)) {
      throw new Error(
        `scenarios.json scenario "${slug}" contains unexpected key "${key}" (not in allowlist)`,
      );
    }
    body[key] = presetFields[key];
  }
  return body;
}

function validateBody(body) {
  const errors = [];

  for (const key of Object.keys(body)) {
    if (!ALLOWED_BODY_KEYS.has(key)) {
      errors.push(`unexpected key "${key}" not in client allowlist`);
    }
  }

  if (body.source !== SOURCE_TOKEN) {
    errors.push(`source must be "${SOURCE_TOKEN}", got ${JSON.stringify(body.source)}`);
  }
  if (
    typeof body.timestampMs !== "number" ||
    !Number.isFinite(body.timestampMs) ||
    body.timestampMs < 0
  ) {
    errors.push("timestampMs must be a non-negative finite number");
  }

  const checkEnum = (field, allowed) => {
    if (!allowed.includes(body[field])) {
      errors.push(
        `${field} must be one of ${allowed.join(" / ")}, got ${JSON.stringify(body[field])}`,
      );
    }
  };
  checkEnum("proximity", ENUM_PROXIMITY);
  checkEnum("gaze", ENUM_GAZE);
  checkEnum("posture", ENUM_POSTURE);
  checkEnum("speechPace", ENUM_SPEECH_PACE);
  checkEnum("voiceEnergy", ENUM_VOICE_ENERGY);
  checkEnum("silence", ENUM_SILENCE);
  checkEnum("interactionState", ENUM_INTERACTION_STATE);

  if (
    typeof body.confidence !== "number" ||
    !Number.isFinite(body.confidence) ||
    body.confidence < 0 ||
    body.confidence > 1
  ) {
    errors.push("confidence must be a finite number in [0, 1]");
  }

  if ("sessionId" in body) {
    if (typeof body.sessionId !== "string" || body.sessionId.length === 0) {
      errors.push("sessionId, if present, must be a non-empty string");
    }
  }
  if ("turnId" in body) {
    if (typeof body.turnId !== "string" || body.turnId.length === 0) {
      errors.push("turnId, if present, must be a non-empty string");
    }
  }

  const serialized = JSON.stringify(body);
  const byteLength = Buffer.byteLength(serialized, "utf8");
  if (byteLength > MAX_BODY_BYTES) {
    errors.push(`serialized body ${byteLength} B exceeds 8 KiB cap`);
  }

  return { errors, byteLength, serialized };
}

// ── HTTP plumbing ────────────────────────────────────────────────────────

function pickRequester(scheme) {
  if (scheme === "https") return httpsRequest;
  if (scheme === "http") return httpRequest;
  throw new Error(`unsupported --scheme "${scheme}" (use http or https)`);
}

function httpSend(opts, method, path, bodyString) {
  const requester = pickRequester(opts.scheme);
  return new Promise((resolveOnce) => {
    let settled = false;
    const settle = (payload) => {
      if (settled) return;
      settled = true;
      resolveOnce(payload);
    };
    const headers = { accept: "application/json" };
    if (bodyString !== null) {
      headers["content-type"] = "application/json";
      headers["content-length"] = Buffer.byteLength(bodyString, "utf8");
    }
    const req = requester(
      {
        method,
        hostname: opts.host,
        port: opts.port,
        path,
        headers,
        timeout: opts.timeoutMs,
      },
      (res) => {
        let chunks = "";
        res.setEncoding("utf8");
        res.on("data", (c) => {
          chunks += c;
        });
        res.on("end", () => {
          let parsed = null;
          let parseErr = null;
          if (chunks.length > 0) {
            try {
              parsed = JSON.parse(chunks);
            } catch (err) {
              parseErr = err.message ?? String(err);
            }
          }
          settle({
            status: res.statusCode ?? 0,
            body: parsed,
            rawBody: chunks,
            parseErr,
          });
        });
        res.on("error", (err) => {
          settle({ status: 0, body: null, networkError: err.code ?? err.message });
        });
      },
    );
    req.on("error", (err) => {
      settle({
        status: 0,
        body: null,
        networkError: err.code ?? err.message ?? String(err),
      });
    });
    req.on("timeout", () => {
      req.destroy(new Error("timeout"));
      settle({ status: 0, body: null, networkError: "timeout" });
    });
    if (bodyString !== null) req.write(bodyString);
    req.end();
  });
}

// ── Response interpretation ──────────────────────────────────────────────

function formatServerError(payload) {
  if (!payload) return "(empty body)";
  if (Array.isArray(payload.errors) && payload.errors.length > 0) {
    return `errors=[${payload.errors.join(" | ")}]`;
  }
  if (typeof payload.reason === "string" && payload.reason.length > 0) {
    return `reason="${payload.reason}"`;
  }
  return JSON.stringify(payload).slice(0, 200);
}

function explainSendResult(slug, result, opts) {
  if (result.networkError) {
    if (result.networkError === "ECONNREFUSED") {
      return {
        ok: false,
        code: "ECONNREFUSED",
        line: `[err ECONNREFUSED] ${slug} · tunnel not up at ${targetLabel(opts)}`,
        hint:
          "Bring the SSH tunnel up first, for example:\n" +
          `  ssh -N -L ${opts.port}:127.0.0.1:<vps-port> <user>@<vps-host>\n` +
          "Then re-run preflight before sending.",
      };
    }
    if (result.networkError === "timeout") {
      return {
        ok: false,
        code: "timeout",
        line: `[err timeout] ${slug} · no response within ${opts.timeoutMs} ms at ${targetLabel(opts)}`,
        hint:
          "Check that the tunnel forwards the right remote port, that the VPS process is running, and that no firewall is dropping packets.",
      };
    }
    return {
      ok: false,
      code: result.networkError,
      line: `[err network] ${slug} · ${result.networkError} at ${targetLabel(opts)}`,
      hint: "Confirm tunnel, network reachability, and VPS process state.",
    };
  }
  switch (result.status) {
    case 202:
      return { ok: true, code: 202, line: `[ok 202] ${slug}` };
    case 400:
      return {
        ok: false,
        code: 400,
        line: `[err 400] ${slug} · schema violation · ${formatServerError(result.body)}`,
        hint:
          "The server rejected the payload at validateRoadshowSignal. Check enum spelling, confidence range, and that no extra keys leaked.",
      };
    case 403: {
      const reason = result.body?.reason ?? "";
      if (typeof reason === "string" && reason.includes("JOI_ROADSHOW_INGEST_ENABLED")) {
        return {
          ok: false,
          code: 403,
          line: `[err 403] ${slug} · feature flag off`,
          hint:
            "Set JOI_ROADSHOW_INGEST_ENABLED=true in the VPS environment and restart the Joi server. See Doc 44 for the full preflight steps.",
        };
      }
      if (typeof reason === "string" && reason.includes("origin")) {
        return {
          ok: false,
          code: 403,
          line: `[err 403] ${slug} · origin rejected`,
          hint:
            "Send through the SSH tunnel so that the request hits 127.0.0.1 (or localhost / ::1). Direct hits from a public hostname are denied by DEC-063 v1.",
        };
      }
      return {
        ok: false,
        code: 403,
        line: `[err 403] ${slug} · ${formatServerError(result.body)}`,
        hint: "Inspect the server response reason field.",
      };
    }
    case 404:
      return {
        ok: false,
        code: 404,
        line: `[err 404] ${slug} · endpoint not found at ${ENDPOINT_SIGNAL}`,
        hint:
          "Confirm the VPS is running a build that includes DEC-063 (the HTTP ingest bridge). On an older build the endpoint does not exist.",
      };
    case 405:
      return {
        ok: false,
        code: 405,
        line: `[err 405] ${slug} · method mismatch`,
        hint:
          "The server expects POST on /api/dev/roadshow/signal and GET on /latest and /history.",
      };
    case 413:
      return {
        ok: false,
        code: 413,
        line: `[err 413] ${slug} · body too large (server cap is 8 KiB)`,
        hint:
          "Trim sessionId / turnId or check that no extra fields were merged into the payload.",
      };
    case 415:
      return {
        ok: false,
        code: 415,
        line: `[err 415] ${slug} · content-type rejected`,
        hint: "Send application/json with no charset override.",
      };
    default:
      return {
        ok: false,
        code: result.status,
        line: `[err ${result.status}] ${slug} · ${formatServerError(result.body)}`,
        hint: "Unexpected status. Inspect server logs for context.",
      };
  }
}

// ── Single send ──────────────────────────────────────────────────────────

async function sendScenario(slug, opts) {
  const scenarios = loadScenarios();
  const preset = scenarios.scenarios[slug];
  if (!preset) {
    throw new Error(`unknown scenario "${slug}"`);
  }
  const body = buildBody(slug, preset, opts);
  const verdict = validateBody(body);
  if (verdict.errors.length > 0) {
    return {
      kind: "client-reject",
      slug,
      errors: verdict.errors,
      byteLength: verdict.byteLength,
    };
  }
  const transport = await httpSend(opts, "POST", ENDPOINT_SIGNAL, verdict.serialized);
  return {
    kind: "server-reply",
    slug,
    transport,
    bodySent: body,
    byteLength: verdict.byteLength,
  };
}

function validateScenarioLocally(slug, opts) {
  const scenarios = loadScenarios();
  const preset = scenarios.scenarios[slug];
  if (!preset) {
    throw new Error(`unknown scenario "${slug}"`);
  }
  const body = buildBody(slug, preset, opts);
  const verdict = validateBody(body);
  return {
    slug,
    body,
    errors: verdict.errors,
    byteLength: verdict.byteLength,
    serialized: verdict.serialized,
  };
}

function sanitizedPreviewBody(body) {
  const preview = { ...body };
  if ("sessionId" in preview) preview.sessionId = "[redacted]";
  if ("turnId" in preview) preview.turnId = "[redacted]";
  return preview;
}

function reportLocalValidation(result, opts, label = "validate") {
  console.log(`[${label}] scenario = ${result.slug}`);
  console.log(`[${label}] target = ${targetLabel(opts)}${ENDPOINT_SIGNAL}`);
  console.log(`[${label}] payload bytes = ${result.byteLength}B`);
  if (result.errors.length > 0) {
    console.error(`[${label}] result = FAIL`);
    for (const e of result.errors) console.error(`  - ${e}`);
    console.error(`[${label}] network = not attempted`);
    return 1;
  }
  console.log(`[${label}] result = ok`);
  console.log(`[${label}] network = not attempted`);
  console.log(JSON.stringify(sanitizedPreviewBody(result.body), null, 2));
  return 0;
}

function reportSendOutcome(outcome, opts) {
  if (outcome.kind === "client-reject") {
    console.error(`[err pre-send] ${outcome.slug} · client-side validation failed:`);
    for (const e of outcome.errors) console.error(`  - ${e}`);
    return 1;
  }
  const explained = explainSendResult(outcome.slug, outcome.transport, opts);
  if (explained.ok) {
    const b = outcome.bodySent;
    console.log(
      `${explained.line} · proximity=${b.proximity} · interactionState=${b.interactionState} · confidence=${b.confidence} · ${outcome.byteLength}B`,
    );
    return 0;
  }
  console.error(explained.line);
  if (explained.hint) {
    for (const ln of explained.hint.split("\n")) console.error(`  → ${ln}`);
  }
  return 1;
}

// ── Burst ────────────────────────────────────────────────────────────────

async function runBurst(opts) {
  console.log(`[burst] target = ${targetLabel(opts)}${ENDPOINT_SIGNAL}`);
  console.log(`[burst] scenarios = ${SCENARIO_SLUGS.join(", ")}`);
  let worst = 0;
  for (const slug of SCENARIO_SLUGS) {
    const outcome = await sendScenario(slug, opts);
    const code = reportSendOutcome(outcome, opts);
    if (code !== 0) worst = code;
    await new Promise((r) => setTimeout(r, 250));
  }
  if (worst === 0) console.log(`[burst] all 5 scenarios accepted (202)`);
  else console.error(`[burst] at least one scenario was rejected`);
  return worst;
}

// ── Preflight ────────────────────────────────────────────────────────────

async function runPreflight(opts) {
  console.log(`[preflight] target = ${targetLabel(opts)}`);
  console.log("");

  // Step 1 — tunnel reachable (GET /latest, expect 200 when flag is on
  // or 403 when flag is off; both prove TCP path works).
  const latest = await httpSend(opts, "GET", ENDPOINT_LATEST, null);
  if (latest.networkError) {
    console.error(`[1/7] tunnel reachable          ... FAIL · ${latest.networkError}`);
    if (latest.networkError === "ECONNREFUSED") {
      console.error(
        `      → no listener at ${targetLabel(opts)}. Bring up the SSH tunnel:`,
      );
      console.error(
        `        ssh -N -L ${opts.port}:127.0.0.1:<vps-port> <user>@<vps-host>`,
      );
    } else if (latest.networkError === "timeout") {
      console.error(`      → request timed out after ${opts.timeoutMs} ms.`);
    }
    return 1;
  }
  if (latest.status !== 200 && latest.status !== 403) {
    console.error(`[1/7] tunnel reachable          ... FAIL · GET /latest → ${latest.status}`);
    return 1;
  }
  console.log(`[1/7] tunnel reachable          ... ok (GET /latest → ${latest.status})`);

  // Step 2 — feature flag. Send an intentionally-malformed POST {} so
  // that we can distinguish "flag off" (403) from "flag on" (400 schema).
  const flagProbe = await httpSend(opts, "POST", ENDPOINT_SIGNAL, "{}");
  if (flagProbe.networkError) {
    console.error(`[2/7] feature flag on           ... FAIL · ${flagProbe.networkError}`);
    return 1;
  }
  if (flagProbe.status === 403) {
    const reason = flagProbe.body?.reason ?? "";
    console.error(`[2/7] feature flag on           ... FAIL · 403 reason="${reason}"`);
    console.error(
      `      → set JOI_ROADSHOW_INGEST_ENABLED=true on the VPS and restart the Joi server.`,
    );
    return 1;
  }
  if (flagProbe.status !== 400) {
    console.error(
      `[2/7] feature flag on           ... FAIL · POST {} → ${flagProbe.status} (expected 400)`,
    );
    return 1;
  }
  console.log(`[2/7] feature flag on           ... ok (POST {} → 400 schema)`);

  // Step 3 — origin policy. We did not send Origin header above; the
  // server's default-deny accepts missing Origin. Just report the contract.
  console.log(
    `[3/7] origin policy             ... ok (no Origin header; tunnel hits 127.0.0.1 / localhost / ::1)`,
  );

  // Step 4 — end-to-end schema. Send approach_screen as the canary.
  const canary = await sendScenario("approach_screen", opts);
  if (canary.kind === "client-reject") {
    console.error(`[4/7] end-to-end schema         ... FAIL · client-side rejected the canary`);
    for (const e of canary.errors) console.error(`      - ${e}`);
    return 1;
  }
  if (canary.transport.status !== 202) {
    console.error(
      `[4/7] end-to-end schema         ... FAIL · approach_screen → ${canary.transport.status} · ${formatServerError(canary.transport.body)}`,
    );
    return 1;
  }
  console.log(
    `[4/7] end-to-end schema         ... ok (POST approach_screen → 202, ${canary.byteLength}B)`,
  );

  // Step 5 — history ring buffer received the canary.
  const history = await httpSend(opts, "GET", ENDPOINT_HISTORY, null);
  if (history.networkError || history.status !== 200) {
    console.error(
      `[5/7] history ringbuf           ... FAIL · GET /history → ${history.status || history.networkError}`,
    );
    return 1;
  }
  const signals = Array.isArray(history.body?.signals) ? history.body.signals : [];
  const sawAppleBridge = signals.some((s) => s && s.source === SOURCE_TOKEN);
  if (!sawAppleBridge) {
    console.error(
      `[5/7] history ringbuf           ... FAIL · no signal with source="${SOURCE_TOKEN}" in /history (length=${signals.length})`,
    );
    return 1;
  }
  console.log(
    `[5/7] history ringbuf           ... ok (GET /history → ${signals.length} signal(s), latest source matches)`,
  );

  // Step 6 — body cap sanity. Already enforced client-side; just report.
  console.log(
    `[6/7] body cap                  ... ok (canary ${canary.byteLength}B < ${MAX_BODY_BYTES}B)`,
  );

  // Step 7 — manual console reminder.
  console.log(`[7/7] console reminder          ... action required:`);
  console.log(`      a. Open ${targetLabel(opts)}/debug.html in your laptop browser.`);
  console.log(`      b. Switch the signal source selector to "${SOURCE_TOKEN}".`);
  console.log(`      c. Confirm the Roadshow panel updates when you run \`send <scenario>\`.`);

  console.log("");
  console.log("→ preflight passed. Ready to demo.");
  return 0;
}

// ── Interactive menu ─────────────────────────────────────────────────────

async function runMenu(opts) {
  const scenarios = loadScenarios();
  console.log("");
  console.log(`Apple Bridge · RoadshowSignal emitter (demo-only)`);
  console.log(`Target: ${targetLabel(opts)}${ENDPOINT_SIGNAL}`);
  console.log("");

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q) => new Promise((res) => rl.question(q, (a) => res(a)));

  const choiceToSlug = {
    1: "approach_screen",
    2: "long_silence",
    3: "fast_speech",
    4: "fragile_memory",
    5: "leaving_frame",
  };

  let exitCode = 0;
  while (true) {
    console.log("  [1] approach_screen    · 走近屏幕");
    console.log("  [2] long_silence       · 长沉默");
    console.log("  [3] fast_speech        · 快速说话");
    console.log("  [4] fragile_memory     · 脆弱记忆");
    console.log("  [5] leaving_frame      · 离开画面");
    console.log("  [a] burst all 5");
    console.log("  [p] preflight check");
    console.log("  [q] quit");
    const ans = (await ask("Pick: ")).trim().toLowerCase();
    if (ans === "q" || ans === "") break;
    if (ans === "a") {
      const code = await runBurst(opts);
      if (code !== 0) exitCode = code;
    } else if (ans === "p") {
      const code = await runPreflight(opts);
      if (code !== 0) exitCode = code;
    } else if (choiceToSlug[ans]) {
      const outcome = await sendScenario(choiceToSlug[ans], opts);
      const code = reportSendOutcome(outcome, opts);
      if (code !== 0) exitCode = code;
      // Silently consult /latest after success to confirm the ring buffer
      // observed it; not fatal if this lookup fails.
      if (code === 0) {
        const latest = await httpSend(opts, "GET", ENDPOINT_LATEST, null);
        if (latest.status === 200 && latest.body?.signal?.source === SOURCE_TOKEN) {
          const sig = latest.body.signal;
          console.log(
            `      /latest: source=${sig.source} · interactionState=${sig.interactionState} · t=${sig.timestampMs}`,
          );
        }
      }
    } else {
      console.log(`  unknown choice "${ans}"`);
    }
    console.log("");
    void scenarios;
  }
  rl.close();
  return exitCode;
}

// ── Self-test on startup (lightweight invariants) ────────────────────────

function runSelfTest() {
  const errors = [];
  try {
    const scenarios = loadScenarios();
    for (const slug of SCENARIO_SLUGS) {
      const preset = scenarios.scenarios[slug];
      for (const key of Object.keys(preset)) {
        if (!ALLOWED_BODY_KEYS.has(key)) {
          errors.push(`scenarios.json[${slug}] has key "${key}" not in allowlist`);
        }
      }
      const body = buildBody(slug, preset, {});
      const verdict = validateBody(body);
      if (verdict.errors.length > 0) {
        errors.push(`scenarios.json[${slug}] failed client validation: ${verdict.errors.join("; ")}`);
      }
      if (verdict.byteLength > MAX_BODY_BYTES) {
        errors.push(`scenarios.json[${slug}] serialized to ${verdict.byteLength}B > 8 KiB cap`);
      }
    }
  } catch (err) {
    errors.push(`self-test load failure: ${err.message ?? err}`);
  }
  return errors;
}

// ── Help text ────────────────────────────────────────────────────────────

function printHelp() {
  const lines = [
    "Apple Bridge Minimal Emitter — demo-only RoadshowSignal v1 sender.",
    "",
    "Usage:",
    "  node tools/apple-bridge/apple_bridge_emitter.mjs <command> [options]",
    "",
    "Commands:",
    "  validate <scenario>       Build and validate one payload locally; no network.",
    "  preflight                 Run the 7-step DEC-063 ingest health check; sends POST probes.",
    "  send <scenario>           Send one RoadshowSignal envelope unless --dry-run is set.",
    "  burst                     Send all 5 scenarios in sequence (~1.3 s); live signals.",
    "  menu                      Interactive picker (1-5, a, p, q); can send live signals.",
    "  help, --help, -h          Show this help.",
    "",
    "Scenarios (Doc 43 §8, frozen):",
    "  approach_screen           proximity=near, posture=leaning_in, seeking_closeness",
    "  long_silence              voiceEnergy=low, silence=long, calm",
    "  fast_speech               speechPace=fast, voiceEnergy=high, anxious",
    "  fragile_memory            gaze=away, speechPace=slow, fragile",
    "  leaving_frame             proximity=absent, gaze=unknown, calm",
    "",
    "Options:",
    "  --host <host>             default 127.0.0.1",
    "  --port <port>             default 7777",
    "  --scheme <http|https>     default http",
    "  --session <id>            optional opaque sessionId",
    "  --turn <id>               optional opaque turnId",
    "  --timeout-ms <n>          default 5000",
    "  --dry-run                 with send: validate and preview locally; no network",
    "",
    "Safety:",
    "  validate and send --dry-run never call the HTTP transport.",
    "  preflight sends POST {} and POST approach_screen canary.",
    "  send without --dry-run, burst, and menu can emit real apple_bridge signals.",
    "",
    "Defaults assume an SSH tunnel from the MacBook to the VPS, for example:",
    "  ssh -N -L 7777:127.0.0.1:<vps-port> <user>@<vps-host>",
    "",
    "Non-claims:",
    "  No real sensor surface is opened. No microphone API is used. No",
    "  camera API is used. No vendor / LLM SDK is loaded. This is a static",
    "  manual emitter; the scenario fields are fixed in scenarios.json.",
    "",
    "References:",
    "  DEC-062 / Doc 43 §3       RoadshowSignal v1 contract",
    "  DEC-063 / Doc 43 §9.A     HTTP ingest bridge",
    "  Doc 44                    Roadshow Demo Runbook + Preflight Checklist",
  ];
  console.log(lines.join("\n"));
}

// ── Entry point ──────────────────────────────────────────────────────────

async function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));

  if (flags.help && positional.length === 0) {
    printHelp();
    return 0;
  }

  const command = positional[0];

  if (!command || command === "help") {
    printHelp();
    return command ? 0 : 1;
  }

  if (!["validate", "preflight", "send", "burst", "menu"].includes(command)) {
    console.error(`unknown command: ${command}`);
    console.error(`run \`node ${process.argv[1]} --help\` for usage.`);
    return 1;
  }

  const flagUsageError = validateFlagUsage(command, flags);
  if (flagUsageError) {
    console.error(flagUsageError);
    console.error(`run \`node ${process.argv[1]} --help\` for usage.`);
    return 1;
  }

  const selfTestErrors = runSelfTest();
  if (selfTestErrors.length > 0) {
    console.error("[startup self-test FAIL]");
    for (const e of selfTestErrors) console.error(`  - ${e}`);
    return 1;
  }

  const opts = buildOptsFromFlags(flags);

  if (opts.scheme !== "http" && opts.scheme !== "https") {
    console.error(`--scheme must be http or https, got "${opts.scheme}"`);
    return 1;
  }
  if (!Number.isFinite(opts.port) || opts.port <= 0 || opts.port > 65535) {
    console.error(`--port must be a valid TCP port, got ${opts.port}`);
    return 1;
  }

  switch (command) {
    case "validate": {
      const slug = positional[1];
      if (!slug) {
        console.error(`\`validate\` requires a scenario slug: ${SCENARIO_SLUGS.join(" | ")}`);
        return 1;
      }
      if (!SCENARIO_SLUGS.includes(slug)) {
        console.error(`unknown scenario "${slug}"`);
        console.error(`valid: ${SCENARIO_SLUGS.join(" | ")}`);
        return 1;
      }
      const result = validateScenarioLocally(slug, opts);
      return reportLocalValidation(result, opts, "validate");
    }
    case "preflight":
      return await runPreflight(opts);
    case "send": {
      const slug = positional[1];
      if (!slug) {
        console.error(`\`send\` requires a scenario slug: ${SCENARIO_SLUGS.join(" | ")}`);
        return 1;
      }
      if (!SCENARIO_SLUGS.includes(slug)) {
        console.error(`unknown scenario "${slug}"`);
        console.error(`valid: ${SCENARIO_SLUGS.join(" | ")}`);
        return 1;
      }
      if (flags["dry-run"]) {
        const result = validateScenarioLocally(slug, opts);
        return reportLocalValidation(result, opts, "dry-run");
      }
      const outcome = await sendScenario(slug, opts);
      return reportSendOutcome(outcome, opts);
    }
    case "burst":
      return await runBurst(opts);
    case "menu":
      return await runMenu(opts);
    default:
      printHelp();
      return 1;
  }
}

main()
  .then((code) => process.exit(typeof code === "number" ? code : 0))
  .catch((err) => {
    console.error(`[fatal] ${err?.stack ?? err?.message ?? String(err)}`);
    process.exit(1);
  });
