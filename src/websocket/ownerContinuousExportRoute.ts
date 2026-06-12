import { mkdir, readFile, writeFile } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";

export const OWNER_CONTINUOUS_EXPORT_PREFIX = "/debug/owner-continuous-exports";
export const DEFAULT_OWNER_CONTINUOUS_EXPORT_ROOT = "/tmp/joi-owner-continuous-exports";

const MAX_BODY_BYTES = 12 * 1024 * 1024;
const EXPORT_KINDS = ["transcript", "log", "latency", "downlink"] as const;
const STRIP_AUDIO_KEYS = new Set([
  "pcm",
  "pcm16",
  "pcm16base64",
  "rawaudio",
  "audiobase64",
  "base64audio",
  "audioblob",
  "audiodata",
  "audiobuffer",
  "blob",
]);

type ExportKind = typeof EXPORT_KINDS[number];
type JsonRecord = Record<string, unknown>;

type OwnerContinuousPayloads = Record<ExportKind, unknown>;

export interface OwnerContinuousExportManifest {
  version: "owner-continuous-auto-export-v1";
  sessionId: string;
  captureId: string;
  reason: string;
  exportedAt: number;
  files: Record<ExportKind, { name: string; path: string; bytes: number }>;
  http: Record<ExportKind | "manifest", string>;
  summary: {
    turnCount: number;
    playbackRecordsCount: number;
    hasPlayedTrue: boolean;
    snapshotBytesRatio: number | null;
  };
}

export function resolveOwnerContinuousExportRoot(rootDir?: string): string {
  const configured = rootDir || process.env.JOI_OWNER_CONTINUOUS_EXPORT_DIR || DEFAULT_OWNER_CONTINUOUS_EXPORT_ROOT;
  const resolved = resolve(configured);
  if (!isAbsolute(resolved)) {
    throw new Error("owner continuous export root must be absolute");
  }
  return resolved;
}

function isUnderDir(candidate: string, parent: string): boolean {
  const parentNorm = resolve(parent);
  const candNorm = resolve(candidate);
  if (candNorm === parentNorm) return true;
  const sep = parentNorm.endsWith("/") ? "" : "/";
  return candNorm.startsWith(parentNorm + sep);
}

function safeSegment(value: unknown, fallback: string): string {
  const raw = typeof value === "string" || typeof value === "number" ? String(value) : fallback;
  const cleaned = raw.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 96);
  return cleaned || fallback;
}

function safeTimestamp(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return Math.trunc(value);
  if (typeof value === "string" && /^\d{1,20}$/.test(value)) return Number(value);
  return Date.now();
}

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function stripRawAudioPayload(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((entry) => stripRawAudioPayload(entry));
  if (!value || typeof value !== "object") return value;
  const out: JsonRecord = {};
  for (const [key, entry] of Object.entries(value as JsonRecord)) {
    const normalized = normalizeKey(key);
    if (normalized !== "audiouri" && STRIP_AUDIO_KEYS.has(normalized)) continue;
    out[key] = stripRawAudioPayload(entry);
  }
  return out;
}

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? value as JsonRecord : {};
}

function payloadsFromBundle(bundle: unknown): OwnerContinuousPayloads {
  const record = asRecord(bundle);
  const rawPayloads = asRecord(record.payloads);
  return {
    transcript: stripRawAudioPayload(rawPayloads.transcript ?? record.transcript ?? {}),
    log: stripRawAudioPayload(rawPayloads.log ?? record.log ?? {}),
    latency: stripRawAudioPayload(rawPayloads.latency ?? record.latency ?? {}),
    downlink: stripRawAudioPayload(rawPayloads.downlink ?? record.downlink ?? {}),
  };
}

function readArray(record: unknown, key: string): unknown[] {
  const value = asRecord(record)[key];
  return Array.isArray(value) ? value : [];
}

function extractSnapshotBytesRatio(downlink: unknown): number | null {
  const top = asRecord(downlink);
  const report = asRecord(top.report);
  const candidates = [top.snapshotBytesRatio, report.snapshotBytesRatio];
  for (const candidate of candidates) {
    if (typeof candidate === "number" && Number.isFinite(candidate)) return candidate;
  }
  return null;
}

function buildSummary(payloads: OwnerContinuousPayloads): OwnerContinuousExportManifest["summary"] {
  const transcriptTurns = readArray(payloads.transcript, "turnTranscripts");
  const logTurns = readArray(payloads.log, "turnTranscripts");
  const playbackRecords = readArray(payloads.log, "playbackRecords");
  return {
    turnCount: transcriptTurns.length || logTurns.length,
    playbackRecordsCount: playbackRecords.length,
    hasPlayedTrue: playbackRecords.some((record) => asRecord(record).played === true),
    snapshotBytesRatio: extractSnapshotBytesRatio(payloads.downlink),
  };
}

function fileNameFor(kind: ExportKind, timestamp: number): string {
  if (kind === "transcript") return `owner-continuous-voice-transcript-${timestamp}.json`;
  if (kind === "log") return `owner-continuous-voice-log-${timestamp}.json`;
  if (kind === "latency") return `realtime-latency-report-${timestamp}.json`;
  return `downlink-lag-report-${timestamp}.json`;
}

async function writeJsonFile(path: string, value: unknown): Promise<number> {
  const body = JSON.stringify(value, null, 2) + "\n";
  await writeFile(path, body, "utf8");
  return Buffer.byteLength(body, "utf8");
}

async function readRequestBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.length;
    if (total > MAX_BODY_BYTES) {
      const err = new Error("body_too_large") as Error & { statusCode?: number };
      err.statusCode = 413;
      throw err;
    }
    chunks.push(buffer);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res: ServerResponse, status: number, payload: unknown, method?: string): void {
  const body = JSON.stringify(payload, null, 2) + "\n";
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": String(Buffer.byteLength(body, "utf8")),
  });
  res.end(method === "HEAD" ? undefined : body);
}

function sendMethodNotAllowed(res: ServerResponse, allow: string): void {
  res.writeHead(405, {
    "content-type": "application/json; charset=utf-8",
    allow,
  });
  res.end(JSON.stringify({ error: "method_not_allowed" }));
}

async function readLatestManifest(rootDir: string): Promise<OwnerContinuousExportManifest | null> {
  try {
    return JSON.parse(await readFile(join(rootDir, "latest", "manifest.json"), "utf8"));
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? (error as { code?: string }).code : undefined;
    if (code === "ENOENT") return null;
    throw error;
  }
}

async function handlePost(req: IncomingMessage, res: ServerResponse, rootDir: string): Promise<void> {
  const bundle = await readRequestBody(req);
  const record = asRecord(bundle);
  const sessionId = safeSegment(record.sessionId, "unknown-session");
  const captureId = safeSegment(record.captureId, "capture");
  const reason = safeSegment(record.reason, "auto_export");
  const exportedAt = safeTimestamp(record.exportedAt);
  const timestamp = String(exportedAt);
  const payloads = payloadsFromBundle(bundle);

  const exportDir = resolve(rootDir, sessionId, timestamp);
  const latestDir = resolve(rootDir, "latest");
  if (!isUnderDir(exportDir, rootDir) || !isUnderDir(latestDir, rootDir)) {
    sendJson(res, 400, { error: "bad_export_path" });
    return;
  }

  await mkdir(exportDir, { recursive: true });
  await mkdir(latestDir, { recursive: true });

  const files = {} as OwnerContinuousExportManifest["files"];
  for (const kind of EXPORT_KINDS) {
    const name = fileNameFor(kind, exportedAt);
    const path = resolve(exportDir, name);
    if (!isUnderDir(path, exportDir)) {
      sendJson(res, 400, { error: "bad_file_path", kind });
      return;
    }
    const bytes = await writeJsonFile(path, payloads[kind]);
    files[kind] = { name, path, bytes };
  }

  const manifest: OwnerContinuousExportManifest = {
    version: "owner-continuous-auto-export-v1",
    sessionId,
    captureId,
    reason,
    exportedAt,
    files,
    http: {
      manifest: `${OWNER_CONTINUOUS_EXPORT_PREFIX}/latest`,
      transcript: `${OWNER_CONTINUOUS_EXPORT_PREFIX}/latest/transcript`,
      log: `${OWNER_CONTINUOUS_EXPORT_PREFIX}/latest/log`,
      latency: `${OWNER_CONTINUOUS_EXPORT_PREFIX}/latest/latency`,
      downlink: `${OWNER_CONTINUOUS_EXPORT_PREFIX}/latest/downlink`,
    },
    summary: buildSummary(payloads),
  };

  await writeJsonFile(resolve(exportDir, "manifest.json"), manifest);
  await writeJsonFile(resolve(latestDir, "manifest.json"), manifest);
  sendJson(res, 200, manifest);
}

async function handleLatest(req: IncomingMessage, res: ServerResponse, rootDir: string, kind?: ExportKind): Promise<void> {
  const manifest = await readLatestManifest(rootDir);
  if (!manifest) {
    sendJson(res, 404, { error: "not_found" }, req.method);
    return;
  }
  if (!kind) {
    sendJson(res, 200, manifest, req.method);
    return;
  }
  const file = manifest.files[kind];
  if (!file || !isUnderDir(file.path, rootDir)) {
    sendJson(res, 404, { error: "not_found", kind }, req.method);
    return;
  }
  try {
    const raw = await readFile(file.path, "utf8");
    const body = raw.endsWith("\n") ? raw : raw + "\n";
    res.writeHead(200, {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "content-length": String(Buffer.byteLength(body, "utf8")),
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? (error as { code?: string }).code : undefined;
    sendJson(res, code === "ENOENT" ? 404 : 500, { error: code === "ENOENT" ? "not_found" : "server_error", kind }, req.method);
  }
}

export async function handleOwnerContinuousExportRequest(
  req: IncomingMessage,
  res: ServerResponse,
  exportRootDir?: string,
): Promise<boolean> {
  const requestUrl = new URL(req.url ?? "/", "http://127.0.0.1");
  const path = requestUrl.pathname;
  if (path !== OWNER_CONTINUOUS_EXPORT_PREFIX && !path.startsWith(`${OWNER_CONTINUOUS_EXPORT_PREFIX}/`)) {
    return false;
  }

  const rootDir = resolveOwnerContinuousExportRoot(exportRootDir);

  try {
    if (path === OWNER_CONTINUOUS_EXPORT_PREFIX) {
      if (req.method !== "POST") sendMethodNotAllowed(res, "POST");
      else await handlePost(req, res, rootDir);
      return true;
    }

    if (path === `${OWNER_CONTINUOUS_EXPORT_PREFIX}/latest`) {
      if (req.method !== "GET" && req.method !== "HEAD") sendMethodNotAllowed(res, "GET, HEAD");
      else await handleLatest(req, res, rootDir);
      return true;
    }

    const latestMatch = new RegExp(`^${OWNER_CONTINUOUS_EXPORT_PREFIX}/latest/(transcript|log|latency|downlink)$`).exec(path);
    if (latestMatch) {
      if (req.method !== "GET" && req.method !== "HEAD") sendMethodNotAllowed(res, "GET, HEAD");
      else await handleLatest(req, res, rootDir, latestMatch[1] as ExportKind);
      return true;
    }

    sendJson(res, 404, { error: "not_found" });
    return true;
  } catch (error) {
    const statusCode = typeof error === "object" && error && "statusCode" in error
      ? Number((error as { statusCode?: number }).statusCode)
      : 500;
    sendJson(res, Number.isFinite(statusCode) ? statusCode : 500, {
      error: error instanceof SyntaxError
        ? "invalid_json"
        : error instanceof Error
          ? error.message
          : "server_error",
    });
    return true;
  }
}
