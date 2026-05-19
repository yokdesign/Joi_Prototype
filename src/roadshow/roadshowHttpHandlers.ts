/**
 * Roadshow Multimodal Signal v1 HTTP ingest bridge handlers
 * （DEC-063 / Doc 43 v0.2 §9.A）。
 *
 * Roadshow Multimodal Signal v1 HTTP ingest bridge handlers
 * (DEC-063 / Doc 43 v0.2 §9.A).
 *
 * 严格 demo-only HTTP 通路：
 * Strictly demo-only HTTP path:
 *   - 3 个 endpoint（POST /api/dev/roadshow/signal、GET /api/dev/roadshow/latest、
 *     GET /api/dev/roadshow/history）；不扩 WebSocket protocol；不扩
 *     `ClientMessage` / `ServerMessage`；不扩 Unity contract。
 *     3 endpoints (POST /api/dev/roadshow/signal, GET
 *     /api/dev/roadshow/latest, GET /api/dev/roadshow/history); does NOT
 *     extend the WebSocket protocol; does NOT extend `ClientMessage` /
 *     `ServerMessage`; does NOT extend the Unity contract.
 *   - Feature flag `JOI_ROADSHOW_INGEST_ENABLED`：默认 `false`，only 字面量
 *     `"true"` 启用，per-call 解析，不缓存。`process.env` 仅在
 *     `isRoadshowIngestEnabled()` 内部读取，全模块唯一 `process.env` 读点。
 *     Feature flag `JOI_ROADSHOW_INGEST_ENABLED`: default `false`, only the
 *     literal `"true"` enables, per-call parsing, never cached. `process.env`
 *     is read only inside `isRoadshowIngestEnabled()`, the sole `process.env`
 *     read site in this module.
 *   - Origin 策略：default-deny non-local。接受 missing Origin / `localhost`
 *     / `127.0.0.1` / `::1`；其它 Origin 一律 403。`JOI_ROADSHOW_INGEST_TRUST_REMOTE`
 *     在 v1 **不**实施（Owner OQ-C）。
 *     Origin policy: default-deny non-local. Accept missing Origin /
 *     `localhost` / `127.0.0.1` / `::1`; any other Origin returns 403.
 *     `JOI_ROADSHOW_INGEST_TRUST_REMOTE` is NOT implemented in v1 (Owner
 *     OQ-C).
 *   - POST body ≤ 8 KiB；`Content-Type` 必须是 `application/json`。
 *     POST body ≤ 8 KiB; `Content-Type` must be `application/json`.
 *   - 响应 envelope 三态闭集（Owner OQ-F）：
 *     Closed tri-state response envelope (Owner OQ-F):
 *       { ok: true }                                    // POST 202 success
 *       { ok: true, signal: RoadshowSignal | null }    // GET /latest
 *       { ok: true, signals: RoadshowSignal[] }        // GET /history
 *       { ok: false, reason?: string, errors?: string[] } // 任一拒收
 *   - OPTIONS preflight 仅对 POST 路由返回 204 + CORS headers
 *     (`Access-Control-Allow-Methods: POST`, `Access-Control-Allow-Origin: *`)
 *     ；标记为 dev-only；不主张 production CORS 策略。
 *     OPTIONS preflight returns 204 + CORS headers only for the POST route
 *     (`Access-Control-Allow-Methods: POST`, `Access-Control-Allow-Origin: *`);
 *     dev-only; no production CORS claim.
 *   - 不写盘、不调 telemetry、不接 MemoryManager / MemoryFirewall /
 *     MemoryTelemetry / SurfacingContext、不映射 DEC-061 `safetyStateHint`、
 *     不构建 training data、不调 vendor / LLM / TTS / ASR、不接真实摄像头
 *     / 麦克风 / Apple capture、TML out of scope。
 *     No disk write; no telemetry; no MemoryManager / MemoryFirewall /
 *     MemoryTelemetry / SurfacingContext wiring; no DEC-061 `safetyStateHint`
 *     mapping; no training data; no vendor / LLM / TTS / ASR call; no real
 *     camera / microphone / Apple capture; TML out of scope.
 */

import type { IncomingMessage, ServerResponse } from "node:http";

import {
  getLatestRoadshowSignal,
  getRoadshowHistory,
  pushRoadshowSignal,
} from "./roadshowSignalIngester.js";
import { validateRoadshowSignal } from "./roadshowSignalValidator.js";

/** Doc 43 v0.2 §9.A 锁定：POST body 上限 8 KiB。 */
const MAX_BODY_BYTES = 8 * 1024;

/** Owner OQ-C 锁定的本地 Origin hostname 闭集。 */
const ALLOWED_LOCAL_HOSTNAMES: ReadonlySet<string> = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
]);

/**
 * Feature flag 唯一读取点（DEC-063 / Doc 43 v0.2 §9.A 第 2 节）。
 *
 * The sole feature-flag read site (DEC-063 / Doc 43 v0.2 §9.A item 2).
 *
 * Per-call parse；never cached；only 字面量 `"true"` 启用。
 * Per-call parse; never cached; only the literal `"true"` enables.
 */
export function isRoadshowIngestEnabled(): boolean {
  return process.env.JOI_ROADSHOW_INGEST_ENABLED === "true";
}

/**
 * Owner OQ-C default-deny non-local Origin gate。
 *
 * Owner OQ-C default-deny non-local Origin gate.
 *
 * Accepts:
 *   - undefined / empty Origin（来自 curl、localhost SSH tunnel 等）
 *     undefined / empty Origin (e.g. curl, localhost SSH tunnel)
 *   - `http(s)://localhost(:port)`
 *   - `http(s)://127.0.0.1(:port)`
 *   - `http(s)://[::1](:port)`
 *
 * Rejects everything else, including parse failures.
 */
function isOriginAllowed(originHeader: string | undefined): boolean {
  if (originHeader === undefined || originHeader === "") return true;
  let parsed: URL;
  try {
    parsed = new URL(originHeader);
  } catch {
    return false;
  }
  const stripped = parsed.hostname.replace(/^\[/, "").replace(/\]$/, "");
  return ALLOWED_LOCAL_HOSTNAMES.has(stripped);
}

function readOriginHeader(req: IncomingMessage): string | undefined {
  const value = req.headers["origin"];
  if (Array.isArray(value)) return value[0];
  return value;
}

function writeJson(res: ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
  });
  res.end(JSON.stringify(payload));
}

function writeFlagOff(res: ServerResponse): void {
  writeJson(res, 403, {
    ok: false,
    reason: "JOI_ROADSHOW_INGEST_ENABLED is false",
  });
}

function writeOriginRejected(res: ServerResponse): void {
  writeJson(res, 403, {
    ok: false,
    reason: "origin not allowed (DEC-063 v1 default-deny)",
  });
}

function writeMethodNotAllowed(
  res: ServerResponse,
  allowedMethod: string,
): void {
  res.writeHead(405, {
    "content-type": "application/json; charset=utf-8",
    allow: allowedMethod,
  });
  res.end(
    JSON.stringify({ ok: false, reason: `method not allowed (expect ${allowedMethod})` }),
  );
}

async function readBodyWithCap(
  req: IncomingMessage,
  cap: number,
): Promise<
  { ok: true; body: string } | { ok: false; status: 413 | 400; reason: string }
> {
  let received = 0;
  const chunks: Buffer[] = [];
  try {
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk)
        ? chunk
        : typeof chunk === "string"
          ? Buffer.from(chunk, "utf8")
          : Buffer.from(chunk as ArrayBufferLike);
      received += buf.length;
      if (received > cap) {
        return { ok: false, status: 413, reason: "body exceeds 8 KiB cap" };
      }
      chunks.push(buf);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "body read error";
    return { ok: false, status: 400, reason: `body read error: ${message}` };
  }
  return { ok: true, body: Buffer.concat(chunks).toString("utf8") };
}

/* ── POST /api/dev/roadshow/signal ─────────────────────────────────────── */

export async function handleRoadshowPost(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  // OPTIONS preflight — dev-only CORS surface; allowed only for the POST
  // route (per Owner OQ-C + Doc 43 v0.2 §9.A item 3 CORS rules).
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-methods": "POST",
      "access-control-allow-origin": "*",
    });
    res.end();
    return;
  }
  if (req.method !== "POST") {
    writeMethodNotAllowed(res, "POST");
    return;
  }
  // Flag gate first (Doc 43 v0.2 §9.A item 2 — body MUST NOT be read when
  // flag is off; also avoids any log-noise / DOS surface when disabled).
  if (!isRoadshowIngestEnabled()) {
    writeFlagOff(res);
    return;
  }
  if (!isOriginAllowed(readOriginHeader(req))) {
    writeOriginRejected(res);
    return;
  }
  const rawContentType = req.headers["content-type"];
  const contentType = Array.isArray(rawContentType)
    ? rawContentType[0]
    : rawContentType;
  if (
    typeof contentType !== "string" ||
    !contentType.toLowerCase().split(";")[0]?.trim().startsWith("application/json")
  ) {
    writeJson(res, 415, {
      ok: false,
      reason: "content-type must be application/json",
    });
    return;
  }

  const bodyResult = await readBodyWithCap(req, MAX_BODY_BYTES);
  if (!bodyResult.ok) {
    writeJson(res, bodyResult.status, { ok: false, reason: bodyResult.reason });
    return;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(bodyResult.body);
  } catch (err) {
    const message = err instanceof Error ? err.message : "JSON parse failed";
    writeJson(res, 400, { ok: false, reason: `invalid JSON: ${message}` });
    return;
  }
  const validation = validateRoadshowSignal(parsed);
  if (!validation.ok) {
    writeJson(res, 400, {
      ok: false,
      errors: [...validation.errors],
    });
    return;
  }
  pushRoadshowSignal(validation.signal);
  writeJson(res, 202, { ok: true });
}

/* ── GET /api/dev/roadshow/latest ──────────────────────────────────────── */

export function handleRoadshowLatest(
  req: IncomingMessage,
  res: ServerResponse,
): void {
  if (req.method !== "GET") {
    writeMethodNotAllowed(res, "GET");
    return;
  }
  if (!isRoadshowIngestEnabled()) {
    writeFlagOff(res);
    return;
  }
  if (!isOriginAllowed(readOriginHeader(req))) {
    writeOriginRejected(res);
    return;
  }
  writeJson(res, 200, { ok: true, signal: getLatestRoadshowSignal() });
}

/* ── GET /api/dev/roadshow/history ─────────────────────────────────────── */

export function handleRoadshowHistory(
  req: IncomingMessage,
  res: ServerResponse,
): void {
  if (req.method !== "GET") {
    writeMethodNotAllowed(res, "GET");
    return;
  }
  if (!isRoadshowIngestEnabled()) {
    writeFlagOff(res);
    return;
  }
  if (!isOriginAllowed(readOriginHeader(req))) {
    writeOriginRejected(res);
    return;
  }
  writeJson(res, 200, { ok: true, signals: [...getRoadshowHistory()] });
}
