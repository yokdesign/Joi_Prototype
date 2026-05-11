import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { isAbsolute, resolve } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";

/**
 * GAP-04 (Doc 28): Serve on-disk TTS audio artifacts through the debug server
 * so evaluators can play `caring_signal_score` samples inline in the debug panel
 * without having to `scp` MP3 files off the host.
 *
 * Security model:
 *
 * - Only `GET` and `HEAD` requests on `/audio/tts-audio/<sessionId>/<filename>` succeed.
 * - `<sessionId>` must match `SAFE_SESSION_ID_RE` (alphanumerics, underscore, dash).
 * - `<filename>` must match `SAFE_FILENAME_RE` (one of the allowed audio
 *   extensions, no dot before the extension, no path separators).
 * - The fully-resolved path is re-checked against the audio root directory via
 *   an `isUnderDir` prefix test. Any attempt to escape via `..` or anything
 *   that lands outside the audio root is rejected with `403 Forbidden`.
 * - Missing files produce `404 Not Found`. Malformed paths return `400 Bad
 *   Request`. Unexpected errors (e.g. EACCES) return `500 Internal Server Error`.
 *
 * The route is intentionally read-only and exposes nothing outside
 * `artifacts/tts-audio/`. No directory listings are served.
 */

/** sessionId must be URL-safe and cannot contain `.`, `/`, `\` or NUL. */
const SAFE_SESSION_ID_RE = /^[A-Za-z0-9_-]+$/;

/** filename must be `<stem>.<ext>` with a supported extension. */
const SAFE_FILENAME_RE = /^[A-Za-z0-9_-]+\.(mp3|wav|opus)$/;

export const AUDIO_ROUTE_PREFIX = "/audio/tts-audio/";

/** Successful resolution — caller may stream the file. */
export interface ResolvedAudioPath {
  status: "ok";
  absolutePath: string;
  contentType: string;
}

/** Rejected resolution — caller should return an HTTP error. */
export interface RejectedAudioPath {
  status: "bad_request" | "forbidden";
  reason: string;
}

export type AudioPathResolution = ResolvedAudioPath | RejectedAudioPath;

/**
 * Pure function: validate a requested `<sessionId>/<filename>` pair against a
 * given audio root directory and return either a resolved absolute path or a
 * structured rejection. Does not touch the filesystem; the caller is responsible
 * for `stat()` and streaming.
 */
export function resolveAudioFilePath(params: {
  sessionId: string;
  filename: string;
  audioRootDir: string;
}): AudioPathResolution {
  const { sessionId, filename, audioRootDir } = params;

  if (!sessionId || !filename) {
    return { status: "bad_request", reason: "missing sessionId or filename" };
  }
  if (sessionId.includes("\0") || filename.includes("\0")) {
    return { status: "bad_request", reason: "null byte in path" };
  }
  if (!SAFE_SESSION_ID_RE.test(sessionId)) {
    return { status: "bad_request", reason: "sessionId contains disallowed characters" };
  }
  if (!SAFE_FILENAME_RE.test(filename)) {
    return { status: "bad_request", reason: "filename is not a supported audio file" };
  }

  // Caller invariant: root must be absolute.
  if (!isAbsolute(audioRootDir)) {
    return { status: "bad_request", reason: "audio root must be absolute" };
  }

  // `resolve()` normalizes `..`. The regexes above should reject `..` already;
  // the prefix check is defense in depth.
  const candidate = resolve(audioRootDir, sessionId, filename);
  if (!isUnderDir(candidate, audioRootDir)) {
    return { status: "forbidden", reason: "resolved path escapes audio root" };
  }

  const contentType =
    filename.endsWith(".mp3") ? "audio/mpeg"
    : filename.endsWith(".wav") ? "audio/wav"
    : filename.endsWith(".opus") ? "audio/ogg"
    : "application/octet-stream";

  return { status: "ok", absolutePath: candidate, contentType };
}

/**
 * Returns true iff `candidate` is the same as `parent` or is strictly inside it.
 * Works for absolute normalized paths. Exported for tests.
 */
export function isUnderDir(candidate: string, parent: string): boolean {
  const parentNorm = resolve(parent);
  const candNorm = resolve(candidate);
  if (candNorm === parentNorm) return true;
  const sep = parentNorm.endsWith("/") ? "" : "/";
  return candNorm.startsWith(parentNorm + sep);
}

/**
 * Parse the URL path for the audio route. Returns `null` when the URL does
 * not target the audio route at all. Returns `{ malformed: true }` when it
 * targets the route but has the wrong shape (so the caller emits 400).
 */
export function parseAudioRoutePath(urlPath: string):
  | null
  | { malformed: true }
  | { malformed: false; sessionId: string; filename: string } {
  if (!urlPath.startsWith(AUDIO_ROUTE_PREFIX)) return null;
  const suffix = urlPath.slice(AUDIO_ROUTE_PREFIX.length);
  const parts = suffix.split("/");
  if (parts.length !== 2) return { malformed: true };
  const [sessionId, filename] = parts;
  if (!sessionId || !filename) return { malformed: true };
  return { malformed: false, sessionId, filename };
}

/**
 * HTTP handler for the audio route. Does nothing and returns `false` if the
 * request does not target the audio prefix (so the caller can fall through
 * to other routes). Otherwise it fully handles the response and returns `true`.
 *
 * Only `GET` and `HEAD` are honored. Any other method on the audio prefix
 * returns 405.
 */
export async function handleAudioRequest(
  req: IncomingMessage,
  res: ServerResponse,
  audioRootDir: string,
): Promise<boolean> {
  const url = req.url ?? "";
  const qIx = url.indexOf("?");
  const pathOnly = qIx === -1 ? url : url.slice(0, qIx);

  const parsed = parseAudioRoutePath(pathOnly);
  if (parsed === null) return false;

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "content-type": "text/plain; charset=utf-8", allow: "GET, HEAD" });
    res.end("method not allowed");
    return true;
  }

  if (parsed.malformed) {
    res.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
    res.end("bad request");
    return true;
  }

  const resolution = resolveAudioFilePath({
    sessionId: parsed.sessionId,
    filename: parsed.filename,
    audioRootDir,
  });

  if (resolution.status !== "ok") {
    const httpStatus = resolution.status === "forbidden" ? 403 : 400;
    res.writeHead(httpStatus, { "content-type": "text/plain; charset=utf-8" });
    res.end(resolution.status);
    return true;
  }

  // stat first so we can produce 404 vs 500 cleanly and populate content-length.
  let size: number;
  try {
    const st = await stat(resolution.absolutePath);
    if (!st.isFile()) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("not found");
      return true;
    }
    size = st.size;
  } catch (err: unknown) {
    const e = err as NodeJS.ErrnoException | undefined;
    if (e?.code === "ENOENT" || e?.code === "ENOTDIR") {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("not found");
      return true;
    }
    res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    res.end("stat error");
    return true;
  }

  res.writeHead(200, {
    "content-type": resolution.contentType,
    "content-length": String(size),
    "cache-control": "private, max-age=60",
  });

  if (req.method === "HEAD") {
    res.end();
    return true;
  }

  const stream = createReadStream(resolution.absolutePath);
  stream.on("error", () => {
    if (!res.writableEnded) res.end();
  });
  stream.pipe(res);
  return true;
}
