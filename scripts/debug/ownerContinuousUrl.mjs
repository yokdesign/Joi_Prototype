#!/usr/bin/env node
import { pathToFileURL } from "node:url";

const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_PORT = 8894;
const DEFAULT_PROTOCOL = "http";

const FLAG_ORDER = [
  "ownerContinuousVoiceV0",
  "presenceMicroResponseAudibleLaneV0",
  "ttsStreamingVerticalSliceV0",
  "webAudioStreamingSeamSchedulerV0",
  "realtimeLatencyV0",
  "downlinkLagV0",
  "ownerContinuousAutoExportV0",
];

const OWNER_CONTINUOUS_FLAGS = ["ownerContinuousVoiceV0"];
const PRESENCE_FLAGS = ["presenceMicroResponseAudibleLaneV0"];
const TTS_STREAMING_SEGMENT_FLAGS = ["ttsStreamingVerticalSliceV0"];
const WEBAUDIO_STREAMING_SEAM_FLAGS = ["webAudioStreamingSeamSchedulerV0"];
const EVIDENCE_FLAGS = ["realtimeLatencyV0", "downlinkLagV0", "ownerContinuousAutoExportV0"];
const RUNTIME_ENV_ORDER = [
  "JOI_FIRST_SPEAKABLE_CHUNK_EARLY_TTS_V0",
  "JOI_TTS_STREAMING_VERTICAL_SLICE_V0",
];
const EARLY_TTS_BACKEND_RUNTIME_ENV = Object.freeze({
  JOI_FIRST_SPEAKABLE_CHUNK_EARLY_TTS_V0: "true",
  JOI_TTS_STREAMING_VERTICAL_SLICE_V0: "true",
});

export const OWNER_CONTINUOUS_URL_PRESETS = Object.freeze({
  "owner-continuous-basic": Object.freeze({
    description: "Owner Continuous voice panel only; no automatic evidence export.",
    flags: Object.freeze([...OWNER_CONTINUOUS_FLAGS]),
  }),
  "presence-cadence-e2e": Object.freeze({
    description: "Presence micro-response cadence/context E2E smoke with five-piece export.",
    flags: Object.freeze([...OWNER_CONTINUOUS_FLAGS, ...PRESENCE_FLAGS, ...EVIDENCE_FLAGS]),
  }),
  "sanitizer-e2e": Object.freeze({
    description: "Speakable text internal phrase sanitizer E2E smoke with five-piece export.",
    flags: Object.freeze([...OWNER_CONTINUOUS_FLAGS, ...PRESENCE_FLAGS, ...EVIDENCE_FLAGS]),
  }),
  "latency-baseline-v2": Object.freeze({
    description: "Realtime latency baseline V2 evidence capture with automatic export.",
    flags: Object.freeze([...OWNER_CONTINUOUS_FLAGS, ...EVIDENCE_FLAGS]),
  }),
  "early-tts-e2e": Object.freeze({
    description: "First Speakable Chunk / Early TTS E2E smoke URL; pair with the generated runtime env so backend segment artifacts are written.",
    flags: Object.freeze([...OWNER_CONTINUOUS_FLAGS, ...TTS_STREAMING_SEGMENT_FLAGS, ...EVIDENCE_FLAGS]),
    runtimeEnv: EARLY_TTS_BACKEND_RUNTIME_ENV,
  }),
  "cosyvoice3-webaudio-seam-e2e": Object.freeze({
    description: "CosyVoice3 streaming browser seam scheduler E2E smoke URL; default-off WebAudio scheduler enabled only by this explicit flag.",
    flags: Object.freeze([...OWNER_CONTINUOUS_FLAGS, ...TTS_STREAMING_SEGMENT_FLAGS, ...WEBAUDIO_STREAMING_SEAM_FLAGS, ...EVIDENCE_FLAGS]),
    runtimeEnv: EARLY_TTS_BACKEND_RUNTIME_ENV,
  }),
  "manual-audible-playback": Object.freeze({
    description: "Owner manual audible playback confirmation with presence lane and export evidence.",
    flags: Object.freeze([...OWNER_CONTINUOUS_FLAGS, ...PRESENCE_FLAGS, ...EVIDENCE_FLAGS]),
  }),
});

function fail(message) {
  throw new Error(message);
}

function normalizePresetName(preset) {
  const name = typeof preset === "string" ? preset.trim() : "";
  if (!name) fail("preset is required");
  if (!Object.prototype.hasOwnProperty.call(OWNER_CONTINUOUS_URL_PRESETS, name)) {
    fail(`unknown preset: ${name}`);
  }
  return name;
}

function parsePort(value) {
  const raw = value === undefined || value === null || value === "" ? DEFAULT_PORT : value;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    fail(`invalid port: ${raw}`);
  }
  return port;
}

function normalizeProtocol(value) {
  const raw = value === undefined || value === null || value === "" ? DEFAULT_PROTOCOL : String(value).replace(/:$/, "");
  if (!/^[a-z][a-z0-9+.-]*$/i.test(raw)) fail(`invalid protocol: ${value}`);
  return raw.toLowerCase();
}

function sortedFlags(flags) {
  const set = new Set(flags);
  return FLAG_ORDER.filter((flag) => set.has(flag));
}

export function listOwnerContinuousUrlPresets() {
  return Object.keys(OWNER_CONTINUOUS_URL_PRESETS);
}

export function requiredFlagsForPreset(preset) {
  const name = normalizePresetName(preset);
  return sortedFlags(OWNER_CONTINUOUS_URL_PRESETS[name].flags);
}

export function runtimeEnvForPreset(preset) {
  const name = normalizePresetName(preset);
  return { ...(OWNER_CONTINUOUS_URL_PRESETS[name].runtimeEnv || {}) };
}

export function runtimeEnvLinesForPreset(preset) {
  const env = runtimeEnvForPreset(preset);
  const ordered = RUNTIME_ENV_ORDER.filter((key) => Object.prototype.hasOwnProperty.call(env, key));
  const extras = Object.keys(env).filter((key) => !ordered.includes(key)).sort();
  return [...ordered, ...extras].map((key) => `${key}=${env[key]}`);
}

export function buildOwnerContinuousUrl(preset, options = {}) {
  const name = normalizePresetName(preset);
  const protocol = normalizeProtocol(options.protocol);
  const host = options.host ? String(options.host) : DEFAULT_HOST;
  const port = parsePort(options.port);
  const url = new URL(`${protocol}://${host}:${port}/`);

  for (const flag of requiredFlagsForPreset(name)) {
    url.searchParams.set(flag, "1");
  }

  return url.toString();
}

export function formatMarkdownLink(url) {
  return `[${url}](${url})`;
}

function extractUrlInput(input) {
  const raw = String(input).trim();
  const looksMarkdownLike = raw.startsWith("[") || raw.includes("](");
  if (!looksMarkdownLike) {
    return { value: raw, error: null };
  }

  const match = raw.match(/^\[[^\]\r\n]*\]\(([^()\s]+)\)$/);
  if (!match) {
    return { value: raw, error: "malformed Markdown link" };
  }

  return { value: match[1], error: null };
}

export function validateOwnerContinuousUrl(input, options = {}) {
  const preset = normalizePresetName(options.preset);
  const requiredFlags = requiredFlagsForPreset(preset);
  const errors = [];
  let url;

  try {
    const extracted = extractUrlInput(input);
    if (extracted.error) {
      return {
        ok: false,
        preset,
        requiredFlags,
        errors: [extracted.error],
      };
    }
    url = new URL(extracted.value);
  } catch (error) {
    return {
      ok: false,
      preset,
      requiredFlags,
      errors: [`invalid URL: ${String(error && error.message ? error.message : error)}`],
    };
  }

  if (url.protocol !== "http:") {
    errors.push("protocol must be http");
  }

  if (url.pathname !== "/") {
    errors.push("path must be /; /debug.html does not serve the debug panel");
  }

  if (options.strictPort) {
    const expectedPort = String(parsePort(options.port));
    const actualPort = url.port || (url.protocol === "http:" ? "80" : "443");
    if (actualPort !== expectedPort) {
      errors.push(`port must be ${expectedPort}; got ${actualPort}`);
    }
  }

  for (const flag of requiredFlags) {
    if (url.searchParams.get(flag) !== "1") {
      errors.push(`missing required flag ${flag}=1`);
    }
  }

  return {
    ok: errors.length === 0,
    preset,
    requiredFlags,
    errors,
  };
}

function usage() {
  return [
    "Usage:",
    "  node scripts/debug/ownerContinuousUrl.mjs <preset> [--port 8894] [--format raw|markdown|json]",
    "  node scripts/debug/ownerContinuousUrl.mjs runtime-env <preset>",
    "  node scripts/debug/ownerContinuousUrl.mjs validate <url> --preset <preset> [--port 8894] [--strict-port]",
    "  node scripts/debug/ownerContinuousUrl.mjs --list",
    "",
    "Presets:",
    ...listOwnerContinuousUrlPresets().map((name) => `  ${name}`),
  ].join("\n");
}

function parseCliArgs(argv) {
  const positionals = [];
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--list") options.list = true;
    else if (arg === "--strict-port") options.strictPort = true;
    else if (arg === "--port") options.port = argv[++index];
    else if (arg === "--host") options.host = argv[++index];
    else if (arg === "--protocol") options.protocol = argv[++index];
    else if (arg === "--preset") options.preset = argv[++index];
    else if (arg === "--format") options.format = argv[++index];
    else if (arg.startsWith("--")) fail(`unknown option: ${arg}`);
    else positionals.push(arg);
  }
  return { positionals, options };
}

function renderGeneratedUrl(preset, options) {
  const url = buildOwnerContinuousUrl(preset, options);
  const format = options.format || "raw";
  if (format === "raw") return url;
  if (format === "markdown") return formatMarkdownLink(url);
  if (format === "json") {
    return JSON.stringify({ preset, url, requiredFlags: requiredFlagsForPreset(preset), runtimeEnv: runtimeEnvForPreset(preset) }, null, 2);
  }
  fail(`unknown format: ${format}`);
}

export function runOwnerContinuousUrlCli(argv = process.argv.slice(2), io = console) {
  const { positionals, options } = parseCliArgs(argv);
  if (options.help) {
    io.log(usage());
    return 0;
  }
  if (options.list) {
    io.log(listOwnerContinuousUrlPresets().join("\n"));
    return 0;
  }

  if (positionals[0] === "runtime-env") {
    const preset = positionals[1] || options.preset;
    if (!preset) fail("runtime-env requires a preset");
    io.log(runtimeEnvLinesForPreset(preset).join("\n"));
    return 0;
  }

  if (positionals[0] === "validate") {
    const inputUrl = positionals[1];
    if (!inputUrl) fail("validate requires a URL");
    if (!options.preset) fail("validate requires --preset");
    const result = validateOwnerContinuousUrl(inputUrl, options);
    if (!result.ok) {
      io.error(`INVALID ${result.preset}`);
      result.errors.forEach((error) => io.error(`- ${error}`));
      return 1;
    }
    io.log(`VALID ${result.preset}`);
    return 0;
  }

  const preset = positionals[0] || "owner-continuous-basic";
  io.log(renderGeneratedUrl(preset, options));
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = runOwnerContinuousUrlCli();
  } catch (error) {
    console.error(String(error && error.message ? error.message : error));
    process.exitCode = 1;
  }
}
