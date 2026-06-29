/**
 * JOI global flight deck probes.
 *
 * This module keeps the existing TUI contract: HTTP probes use GET only,
 * shell access uses execFile with a closed allowlist, and docs mode reads
 * only WORKING_ON.md plus Docs/AI_HANDOFF.md. No environment files are read.
 */

import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import net from "node:net";

import type {
  CliArgs,
  GlobalObservationFrame,
  LatencyMatrixInput,
  LatencyMatrixRow,
  ProbeStatus,
  Snapshot,
  TuiProfile,
} from "./types.js";

export type GlobalFrameProvider = (
  snapshot: Snapshot,
) => Promise<GlobalObservationFrame | null>;

export const READ_ONLY_SSH_COMMANDS = [
  "true",
  "nvidia-smi --query-gpu=index,name,memory.used,memory.total,utilization.gpu --format=csv,noheader,nounits",
] as const;

type ReadOnlySshCommand = (typeof READ_ONLY_SSH_COMMANDS)[number];

interface ProbeTiming {
  ok: boolean;
  latencyMs: number | null;
  errorClass: string | null;
  bodyPreview?: string;
}

export function createLatencyMatrixTracker(windowSize: number): {
  record(input: LatencyMatrixInput): LatencyMatrixRow;
} {
  const cap = Math.max(1, Math.floor(windowSize));
  const samples = new Map<string, number[]>();
  return {
    record(input: LatencyMatrixInput): LatencyMatrixRow {
      const current = primaryLatency(input);
      const arr = samples.get(input.id) ?? [];
      if (current != null) {
        arr.push(current);
        while (arr.length > cap) arr.shift();
        samples.set(input.id, arr);
      }
      return {
        ...input,
        p50: percentile(arr, 0.5),
        p95: percentile(arr, 0.95),
        max: arr.length > 0 ? Math.max(...arr) : null,
        samples: arr.length,
      };
    },
  };
}

export function buildMockGlobalObservationFrame(args: {
  capturedAtMs: number;
  profile: TuiProfile;
  target: string;
  label: string;
}): GlobalObservationFrame {
  const tracker = createLatencyMatrixTracker(24);
  const rows: LatencyMatrixInput[] = [
    latencyInput("win_himo_ssh", "Win11 -> HIMO SSH", "unknown", null, null, null, null, null, "remote_process_cannot_measure_outer_ssh"),
    latencyInput("win_himo_runtime", "Win11 -> HIMO runtime tunnel", "ok", 2, 4, null, null, args.capturedAtMs, null),
    latencyInput("himo_opc_ssh", "HIMO -> OPC SSH", "ok", null, null, null, 5, args.capturedAtMs, null),
    latencyInput("himo_opc_gemma", "HIMO -> OPC Gemma service", "ok", 2, 7, null, null, args.capturedAtMs, null),
    latencyInput("himo_opc_asr", "HIMO -> OPC ASR service", "unconfigured", null, null, null, null, null, "asr_url_not_configured"),
    latencyInput("himo_opc_tts", "HIMO -> OPC TTS service", "unconfigured", null, null, null, null, null, "tts_url_not_configured"),
    latencyInput("win_himo_opc_gemma", "Win11 -> HIMO -> OPC Gemma", "ok", 3, 8, null, null, args.capturedAtMs, null),
    latencyInput("win_public_proxy", "Win11 -> public endpoint / Warp / Cloudflare proxy", "unconfigured", null, null, null, null, null, "public_url_not_configured"),
  ];
  return buildFrame({
    profile: args.profile,
    capturedAtMs: args.capturedAtMs,
    target: args.target,
    label: args.label,
    projectWp: {
      activeId: "WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-RESPONSE-SHAPING-PLAN-01",
      status: "REVIEW READY / NO_COMMIT",
      source: "WORKING_ON.md",
    },
    runtimeStatus: "ok",
    runtimeService: "joi-phase1-prototype",
    opcHost: "joi-opc-4x4090",
    opcStatus: "ok",
    opcSummary: "4x4090 read-only probe mocked",
    gpuCount: 4,
    gemmaStatus: "ok",
    asrStatus: "unconfigured",
    ttsStatus: "unconfigured",
    latencyRows: rows.map((r) => tracker.record(r)),
  });
}

export function createGlobalObservationProvider(args: CliArgs): GlobalFrameProvider | undefined {
  if (args.profile === "core") return undefined;
  const tracker = createLatencyMatrixTracker(args.latencyWindow);
  if (args.mock) {
    return async (snapshot) => buildMockGlobalObservationFrame({
      capturedAtMs: snapshot.capturedAtMs,
      profile: args.profile,
      target: snapshot.target,
      label: snapshot.label,
    });
  }
  return async (snapshot) => collectGlobalObservationFrame(args, snapshot, tracker);
}

async function collectGlobalObservationFrame(
  args: CliArgs,
  snapshot: Snapshot,
  tracker: ReturnType<typeof createLatencyMatrixTracker>,
): Promise<GlobalObservationFrame> {
  const capturedAtMs = Date.now();
  const docs = await readProjectWpSummary();

  if (args.profile === "docs-only") {
    return buildFrame({
      profile: args.profile,
      capturedAtMs,
      target: snapshot.target,
      label: snapshot.label,
      projectWp: docs,
      runtimeStatus: "unknown",
      runtimeService: "docs-only",
      opcHost: args.opcHost,
      opcStatus: "unknown",
      opcSummary: "docs-only profile",
      gpuCount: null,
      gemmaStatus: "unknown",
      asrStatus: "unknown",
      ttsStatus: "unknown",
      latencyRows: defaultLatencyRows(capturedAtMs).map((r) => tracker.record(r)),
    });
  }

  const [runtimeTcp, runtimeHttp, opcSsh, opcGpu, gemmaTcp, gemmaHttp, asr, tts, publicProbe] = await Promise.all([
    probeTcpUrl(args.target, args.probeTimeoutMs),
    probeHttp(args.target, "/health", args.probeTimeoutMs),
    probeSsh(args.opcHost, "true", args.probeTimeoutMs),
    probeSsh(args.opcHost, READ_ONLY_SSH_COMMANDS[1], args.probeTimeoutMs),
    probeTcpUrl(args.gemmaUrl, args.probeTimeoutMs),
    probeHttp(args.gemmaUrl, "/models", args.probeTimeoutMs),
    args.asrUrl == null ? Promise.resolve(null) : probeHttp(args.asrUrl, "/health", args.probeTimeoutMs),
    args.ttsUrl == null ? Promise.resolve(null) : probeHttp(args.ttsUrl, "/health", args.probeTimeoutMs),
    args.publicUrl == null ? Promise.resolve(null) : probeHttp(args.publicUrl, "/models", args.probeTimeoutMs),
  ]);

  const runtimeStatus = statusFromHttp(runtimeHttp);
  const gemmaStatus = statusFromHttp(gemmaHttp);
  const asrStatus = asr == null ? "unconfigured" : statusFromHttp(asr);
  const ttsStatus = tts == null ? "unconfigured" : statusFromHttp(tts);
  const opcStatus = opcSsh.ok ? "ok" : "degraded";
  const gpuSummary = summarizeGpu(opcGpu.bodyPreview);
  const rows = [
    latencyInput("win_himo_ssh", "Win11 -> HIMO SSH", "unknown", null, null, null, null, null, "remote_process_cannot_measure_outer_ssh"),
    latencyInput("win_himo_runtime", "Win11 -> HIMO runtime tunnel", runtimeStatus, runtimeTcp.latencyMs, runtimeHttp.latencyMs, null, null, runtimeHttp.ok ? capturedAtMs : null, runtimeHttp.errorClass),
    latencyInput("himo_opc_ssh", "HIMO -> OPC SSH", opcStatus, null, null, null, opcSsh.latencyMs, opcSsh.ok ? capturedAtMs : null, opcSsh.errorClass),
    latencyInput("himo_opc_gemma", "HIMO -> OPC Gemma service", gemmaStatus, gemmaTcp.latencyMs, gemmaHttp.latencyMs, null, null, gemmaHttp.ok ? capturedAtMs : null, gemmaHttp.errorClass),
    latencyInput("himo_opc_asr", "HIMO -> OPC ASR service", asrStatus, null, asr?.latencyMs ?? null, null, null, asr?.ok ? capturedAtMs : null, asr?.errorClass ?? (args.asrUrl == null ? "asr_url_not_configured" : null)),
    latencyInput("himo_opc_tts", "HIMO -> OPC TTS service", ttsStatus, null, tts?.latencyMs ?? null, null, null, tts?.ok ? capturedAtMs : null, tts?.errorClass ?? (args.ttsUrl == null ? "tts_url_not_configured" : null)),
    latencyInput("win_himo_opc_gemma", "Win11 -> HIMO -> OPC Gemma", gemmaStatus, gemmaTcp.latencyMs, gemmaHttp.latencyMs, null, null, gemmaHttp.ok ? capturedAtMs : null, gemmaHttp.errorClass),
    latencyInput("win_public_proxy", "Win11 -> public endpoint / Warp / Cloudflare proxy", args.publicUrl == null ? "unconfigured" : statusFromHttp(publicProbe!), null, publicProbe?.latencyMs ?? null, null, null, publicProbe?.ok ? capturedAtMs : null, publicProbe?.errorClass ?? (args.publicUrl == null ? "public_url_not_configured" : null)),
  ];

  return buildFrame({
    profile: args.profile,
    capturedAtMs,
    target: snapshot.target,
    label: snapshot.label,
    projectWp: docs,
    runtimeStatus,
    runtimeService: serviceFromHealth(snapshot),
    opcHost: args.opcHost,
    opcStatus,
    opcSummary: gpuSummary.summary,
    gpuCount: gpuSummary.count,
    gemmaStatus,
    asrStatus,
    ttsStatus,
    latencyRows: rows.map((r) => tracker.record(r)),
  });
}

function buildFrame(args: {
  profile: TuiProfile;
  capturedAtMs: number;
  target: string;
  label: string;
  projectWp: GlobalObservationFrame["projectWp"];
  runtimeStatus: ProbeStatus;
  runtimeService: string;
  opcHost: string;
  opcStatus: ProbeStatus;
  opcSummary: string;
  gpuCount: number | null;
  gemmaStatus: ProbeStatus;
  asrStatus: ProbeStatus;
  ttsStatus: ProbeStatus;
  latencyRows: LatencyMatrixRow[];
}): GlobalObservationFrame {
  return {
    profile: args.profile,
    capturedAtMs: args.capturedAtMs,
    target: args.target,
    label: args.label,
    projectWp: args.projectWp,
    runtime: {
      status: args.runtimeStatus,
      service: args.runtimeService,
      target: args.target,
    },
    voicePipeline: {
      asr: args.asrStatus,
      tts: args.ttsStatus,
      gemma: args.gemmaStatus,
      ttfaBand: "observed via bounded evidence",
      currentFocus: "CosyVoice3 first-audio, seam, long-form handoff, Gemma OPC readiness",
    },
    opcGpu: {
      status: args.opcStatus,
      host: args.opcHost,
      gpuCount: args.gpuCount,
      summary: args.opcSummary,
    },
    models: [
      {
        name: "gemma-4-31b-jang-crack-Q8_0",
        status: args.gemmaStatus,
        path: "/data/joi-voice-lab/models/Gemma-4-31B-JANG_4M-CRACK-GGUF/gemma-4-31b-jang-crack-Q8_0.gguf",
        size: "~33 GB",
        placement: "OPC model storage; nfs/overlay placement is observed, not changed",
      },
      {
        name: "mmproj-gemma-4-31B-it-Q8_0.gguf",
        status: args.gemmaStatus,
        path: "/data/joi-voice-lab/models/Gemma-4-31B-JANG_4M-CRACK-GGUF/mmproj-gemma-4-31B-it-Q8_0.gguf",
        size: "vision adapter",
        placement: "OPC model storage; read-only metadata only",
      },
    ],
    tunnels: [
      {
        name: "runtime",
        status: args.runtimeStatus,
        endpoint: args.target,
        note: "HIMO runtime tunnel health via GET only",
      },
      {
        name: "gemma",
        status: args.gemmaStatus,
        endpoint: "http://127.0.0.1:18088/v1",
        note: "OpenAI-compatible /models probe only",
      },
      {
        name: "public proxy",
        status: rowStatus(args.latencyRows, "win_public_proxy"),
        endpoint: "configured only when --public-url is supplied",
        note: "Warp / Cloudflare health visibility",
      },
    ],
    latencyMatrix: args.latencyRows,
    evidence: {
      freshness: "ok",
      latestSource: args.projectWp.source,
      sources: ["WORKING_ON.md", "Docs/AI_HANDOFF.md"],
      notes: [
        "bounded evidence only",
        "no raw prompt, transcript, provider body, audio, PCM, base64, or secret output",
      ],
    },
    safety: {
      readOnly: true,
      noRuntimeSmoke: true,
      noRecognizeOrSynthesize: true,
      noEnvOrSecrets: true,
      wallaWemUntouched: true,
      summary: [
        "Walla WEM unread and untouched",
        "no recognize/synthesize calls",
        "no .env or secrets touched",
        "no service lifecycle action",
      ],
    },
  };
}

function defaultLatencyRows(now: number): LatencyMatrixInput[] {
  return [
    latencyInput("win_himo_ssh", "Win11 -> HIMO SSH", "unknown", null, null, null, null, null, "docs_only"),
    latencyInput("win_himo_runtime", "Win11 -> HIMO runtime tunnel", "unknown", null, null, null, null, null, "docs_only"),
    latencyInput("himo_opc_ssh", "HIMO -> OPC SSH", "unknown", null, null, null, null, null, "docs_only"),
    latencyInput("himo_opc_gemma", "HIMO -> OPC Gemma service", "unknown", null, null, null, null, null, "docs_only"),
    latencyInput("himo_opc_asr", "HIMO -> OPC ASR service", "unknown", null, null, null, null, null, "docs_only"),
    latencyInput("himo_opc_tts", "HIMO -> OPC TTS service", "unknown", null, null, null, null, null, "docs_only"),
    latencyInput("win_himo_opc_gemma", "Win11 -> HIMO -> OPC Gemma", "unknown", null, null, null, null, null, "docs_only"),
    latencyInput("win_public_proxy", "Win11 -> public endpoint / Warp / Cloudflare proxy", "unconfigured", null, null, null, null, now, "public_url_not_configured"),
  ];
}

function latencyInput(
  id: string,
  label: string,
  status: ProbeStatus,
  tcpConnectMs: number | null,
  httpHealthMs: number | null,
  wsRttMs: number | null,
  sshProbeMs: number | null,
  lastOkAt: number | null,
  errorClass: string | null,
): LatencyMatrixInput {
  return { id, label, status, tcpConnectMs, httpHealthMs, wsRttMs, sshProbeMs, lastOkAt, errorClass };
}

async function probeHttp(baseUrl: string, path: string, timeoutMs: number): Promise<ProbeTiming> {
  const url = joinUrl(baseUrl, path);
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: "GET", headers: { accept: "application/json" }, signal: controller.signal });
    const latencyMs = Date.now() - started;
    return { ok: res.ok, latencyMs, errorClass: res.ok ? null : `HTTP_${res.status}` };
  } catch (err) {
    return { ok: false, latencyMs: Date.now() - started, errorClass: classifyError(err) };
  } finally {
    clearTimeout(timer);
  }
}

function probeTcpUrl(rawUrl: string, timeoutMs: number): Promise<ProbeTiming> {
  const started = Date.now();
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return Promise.resolve({ ok: false, latencyMs: null, errorClass: "invalid_url" });
  }
  const port = Number(url.port || (url.protocol === "https:" ? 443 : 80));
  return new Promise((resolve) => {
    const socket = net.connect({ host: url.hostname, port });
    const done = (ok: boolean, errorClass: string | null) => {
      socket.destroy();
      resolve({ ok, latencyMs: Date.now() - started, errorClass });
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => done(true, null));
    socket.once("timeout", () => done(false, "tcp_timeout"));
    socket.once("error", (err) => done(false, classifyError(err)));
  });
}

function probeSsh(host: string, command: ReadOnlySshCommand, timeoutMs: number): Promise<ProbeTiming> {
  if (!READ_ONLY_SSH_COMMANDS.includes(command)) {
    return Promise.resolve({ ok: false, latencyMs: null, errorClass: "ssh_command_not_allowlisted" });
  }
  const started = Date.now();
  const seconds = Math.max(1, Math.ceil(timeoutMs / 1000));
  const args = ["-o", "BatchMode=yes", "-o", `ConnectTimeout=${seconds}`, host, command];
  return new Promise((resolve) => {
    execFile("ssh", args, { timeout: timeoutMs, maxBuffer: 32_000 }, (err, stdout) => {
      const latencyMs = Date.now() - started;
      if (err != null) {
        resolve({ ok: false, latencyMs, errorClass: classifyError(err), bodyPreview: safePreview(stdout) });
        return;
      }
      resolve({ ok: true, latencyMs, errorClass: null, bodyPreview: safePreview(stdout) });
    });
  });
}

async function readProjectWpSummary(): Promise<GlobalObservationFrame["projectWp"]> {
  const working = await safeReadAllowlisted("WORKING_ON.md");
  const handoff = await safeReadAllowlisted("Docs/AI_HANDOFF.md");
  const activeId = matchFirst(working, /\| ID \| `([^`]+)` \|/) ?? matchFirst(handoff, /`(WP-JOI-[^`]+)`/) ?? "unknown";
  const status = matchFirst(working, /\| 状态 \/ Status \| \*\*([^*]+)\*\*/) ?? matchFirst(working, /\| 状态 \/ Status \| ([^|]+)\|/) ?? "unknown";
  return { activeId, status: status.trim(), source: "WORKING_ON.md + Docs/AI_HANDOFF.md" };
}

async function safeReadAllowlisted(path: "WORKING_ON.md" | "Docs/AI_HANDOFF.md"): Promise<string> {
  try {
    return await readFile(path, "utf8");
  } catch {
    return "";
  }
}

function summarizeGpu(text: string | undefined): { count: number | null; summary: string } {
  const safe = safePreview(text ?? "");
  if (safe.length === 0) return { count: null, summary: "gpu probe unavailable" };
  const rows = safe.split(/\n+/).filter((line) => line.trim().length > 0);
  return { count: rows.length, summary: rows.slice(0, 2).join(" | ") };
}

function statusFromHttp(probe: ProbeTiming): ProbeStatus {
  if (probe.ok) return "ok";
  if (probe.errorClass === "HTTP_404") return "degraded";
  return "down";
}

function serviceFromHealth(snapshot: Snapshot): string {
  if (snapshot.health.data == null) return "unknown";
  return String(snapshot.health.data.service ?? "unknown");
}

function rowStatus(rows: LatencyMatrixRow[], id: string): ProbeStatus {
  return rows.find((row) => row.id === id)?.status ?? "unknown";
}

function primaryLatency(input: LatencyMatrixInput): number | null {
  return input.httpHealthMs ?? input.sshProbeMs ?? input.tcpConnectMs ?? input.wsRttMs;
}

function percentile(values: readonly number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.max(0, Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1));
  return sorted[idx];
}

function joinUrl(base: string, path: string): string {
  const b = base.replace(/\/+$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${b}${p}`;
}

function classifyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? "unknown");
  const lower = msg.toLowerCase();
  if (lower.includes("abort") || lower.includes("timeout")) return "timeout";
  if (lower.includes("refused")) return "connection_refused";
  if (lower.includes("not found")) return "not_found";
  return safePreview(msg).replace(/[^A-Za-z0-9_.-]/g, "_").slice(0, 48) || "error";
}

function safePreview(text: string): string {
  return text
    .replace(/\u001b\[[0-9;]*[a-zA-Z]/g, "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/(?:sk-[A-Za-z0-9_-]+|Bearer\s+[A-Za-z0-9._-]+)/g, "[redacted]")
    .slice(0, 240);
}

function matchFirst(text: string, re: RegExp): string | null {
  const match = text.match(re);
  return match?.[1] ?? null;
}
