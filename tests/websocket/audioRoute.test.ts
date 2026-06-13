/**
 * Tests for the audio route (Doc 28 GAP-04).
 *
 * Coverage:
 * - pure validation (resolveAudioFilePath, parseAudioRoutePath, isUnderDir)
 * - end-to-end through the handleAudioRequest handler, using mock req/res
 *   and a real temp directory (no Node HTTP server required)
 *
 * Security focus: path traversal, double-dot escapes, null bytes, wrong method,
 * wrong extension, disallowed characters.
 */

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Readable, Writable } from "node:stream";
import type { IncomingMessage, ServerResponse } from "node:http";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  AUDIO_ROUTE_PREFIX,
  handleAudioRequest,
  isUnderDir,
  parseAudioRoutePath,
  resolveAudioFilePath,
} from "../../src/websocket/audioRoute.js";

// ── Mock req/res helpers ─────────────────────────────────────────────

interface MockResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: Buffer;
  res: ServerResponse;
  done: Promise<void>;
}

function makeMockReq(url: string, method: "GET" | "HEAD" | "POST" | "PUT" | "DELETE" = "GET"): IncomingMessage {
  const req = new Readable({ read() {} }) as unknown as IncomingMessage;
  req.url = url;
  req.method = method;
  req.headers = {};
  return req;
}

function makeMockRes(): MockResponse {
  const chunks: Buffer[] = [];
  let doneResolve: (() => void) | undefined;
  const done = new Promise<void>((r) => { doneResolve = r; });

  const writable = new Writable({
    write(chunk, _enc, cb) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      cb();
    },
  }) as unknown as ServerResponse;

  const state: MockResponse = {
    statusCode: 0,
    headers: {},
    body: Buffer.alloc(0),
    res: writable,
    done,
  };

  writable.writeHead = ((status: number, headers?: Record<string, string>) => {
    state.statusCode = status;
    if (headers) {
      for (const [k, v] of Object.entries(headers)) state.headers[k.toLowerCase()] = String(v);
    }
    return writable;
  }) as unknown as ServerResponse["writeHead"];

  // end() finalizes and resolves
  const origEnd = writable.end.bind(writable);
  writable.end = ((chunk?: unknown) => {
    if (chunk !== undefined) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      chunks.push(buf);
    }
    state.body = Buffer.concat(chunks);
    doneResolve?.();
    return origEnd();
  }) as unknown as ServerResponse["end"];

  // When the file stream pipes, `Writable` emits `finish` once upstream `end()` is called.
  writable.on("finish", () => {
    state.body = Buffer.concat(chunks);
    doneResolve?.();
  });

  return state;
}

// ── Temp filesystem fixture ──────────────────────────────────────────

let tmpRoot: string;
let audioRoot: string;
const SESSION_ID = "doc27-s3-1-1234567890";
const GOOD_FILE = "abc123-def.mp3";
const GOOD_WAV_FILE = "turn-ready.wav";

beforeEach(async () => {
  tmpRoot = await mkdtemp(join(tmpdir(), "joi-audio-test-"));
  audioRoot = join(tmpRoot, "tts-audio");
  await mkdir(join(audioRoot, SESSION_ID), { recursive: true });
  await writeFile(join(audioRoot, SESSION_ID, GOOD_FILE), Buffer.from([0xff, 0xfb, 0x90, 0x00]));
  await writeFile(join(audioRoot, SESSION_ID, GOOD_WAV_FILE), Buffer.from([0x52, 0x49, 0x46, 0x46]));
  // Also plant a file OUTSIDE the audio root to prove we never reach it.
  await writeFile(join(tmpRoot, "secret.txt"), "SECRET");
});

afterEach(async () => {
  await rm(tmpRoot, { recursive: true, force: true });
});

// ── parseAudioRoutePath ──────────────────────────────────────────────

describe("parseAudioRoutePath", () => {
  it("returns null for unrelated URLs", () => {
    expect(parseAudioRoutePath("/")).toBeNull();
    expect(parseAudioRoutePath("/api/kpis")).toBeNull();
    expect(parseAudioRoutePath("/audio")).toBeNull();
  });

  it("parses a valid route into sessionId + filename", () => {
    const out = parseAudioRoutePath(`${AUDIO_ROUTE_PREFIX}sess1/file1.mp3`);
    expect(out).toEqual({ malformed: false, sessionId: "sess1", filename: "file1.mp3" });
  });

  it("rejects extra segments", () => {
    expect(parseAudioRoutePath(`${AUDIO_ROUTE_PREFIX}a/b/c.mp3`)).toEqual({ malformed: true });
    expect(parseAudioRoutePath(`${AUDIO_ROUTE_PREFIX}a/`)).toEqual({ malformed: true });
    expect(parseAudioRoutePath(AUDIO_ROUTE_PREFIX)).toEqual({ malformed: true });
  });
});

// ── isUnderDir ───────────────────────────────────────────────────────

describe("isUnderDir", () => {
  it("same dir is considered under", () => {
    expect(isUnderDir("/tmp/x", "/tmp/x")).toBe(true);
  });
  it("strict child is under", () => {
    expect(isUnderDir("/tmp/x/y.mp3", "/tmp/x")).toBe(true);
  });
  it("sibling with shared prefix is NOT under", () => {
    expect(isUnderDir("/tmp/xxx", "/tmp/x")).toBe(false);
  });
  it("parent is NOT under", () => {
    expect(isUnderDir("/tmp", "/tmp/x")).toBe(false);
  });
  it("unrelated path is NOT under", () => {
    expect(isUnderDir("/etc/passwd", "/tmp/x")).toBe(false);
  });
});

// ── resolveAudioFilePath (pure) ──────────────────────────────────────

describe("resolveAudioFilePath", () => {
  it("accepts a valid session + mp3 filename", () => {
    const out = resolveAudioFilePath({
      sessionId: "s1",
      filename: "t1.mp3",
      audioRootDir: "/var/audio",
    });
    expect(out.status).toBe("ok");
    if (out.status === "ok") {
      expect(out.contentType).toBe("audio/mpeg");
      expect(out.absolutePath).toBe("/var/audio/s1/t1.mp3");
    }
  });

  it("accepts wav and opus", () => {
    expect(
      resolveAudioFilePath({ sessionId: "s1", filename: "a.wav", audioRootDir: "/r" }).status
    ).toBe("ok");
    expect(
      resolveAudioFilePath({ sessionId: "s1", filename: "a.opus", audioRootDir: "/r" }).status
    ).toBe("ok");
  });

  it("rejects unsupported extensions", () => {
    const out = resolveAudioFilePath({
      sessionId: "s1",
      filename: "a.exe",
      audioRootDir: "/r",
    });
    expect(out.status).toBe("bad_request");
  });

  it("rejects a sessionId that tries to escape with ..", () => {
    const out = resolveAudioFilePath({
      sessionId: "..",
      filename: "x.mp3",
      audioRootDir: "/var/audio",
    });
    expect(out.status).toBe("bad_request");
  });

  it("rejects a filename with a slash", () => {
    const out = resolveAudioFilePath({
      sessionId: "s1",
      filename: "../x.mp3",
      audioRootDir: "/var/audio",
    });
    expect(out.status).toBe("bad_request");
  });

  it("rejects null bytes", () => {
    const out = resolveAudioFilePath({
      sessionId: "s1\0",
      filename: "a.mp3",
      audioRootDir: "/var/audio",
    });
    expect(out.status).toBe("bad_request");
  });

  it("rejects a non-absolute audio root", () => {
    const out = resolveAudioFilePath({
      sessionId: "s1",
      filename: "a.mp3",
      audioRootDir: "relative/path",
    });
    expect(out.status).toBe("bad_request");
  });

  it("rejects missing inputs", () => {
    expect(
      resolveAudioFilePath({ sessionId: "", filename: "a.mp3", audioRootDir: "/r" }).status
    ).toBe("bad_request");
    expect(
      resolveAudioFilePath({ sessionId: "s", filename: "", audioRootDir: "/r" }).status
    ).toBe("bad_request");
  });
});

// ── handleAudioRequest (integration with mocked req/res and real fs) ─

describe("handleAudioRequest", () => {
  it("returns false for URLs outside the audio prefix", async () => {
    const req = makeMockReq("/api/kpis");
    const res = makeMockRes();
    const handled = await handleAudioRequest(req, res.res, audioRoot);
    expect(handled).toBe(false);
    expect(res.statusCode).toBe(0);
  });

  it("200 with correct headers for an existing mp3", async () => {
    const req = makeMockReq(`${AUDIO_ROUTE_PREFIX}${SESSION_ID}/${GOOD_FILE}`);
    const res = makeMockRes();
    const handled = await handleAudioRequest(req, res.res, audioRoot);
    expect(handled).toBe(true);
    await res.done;
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-type"]).toBe("audio/mpeg");
    expect(res.headers["content-length"]).toBe("4");
    expect(res.body.length).toBe(4);
    expect(res.body[0]).toBe(0xff);
  });

  it("HEAD returns headers but no body", async () => {
    const req = makeMockReq(`${AUDIO_ROUTE_PREFIX}${SESSION_ID}/${GOOD_FILE}`, "HEAD");
    const res = makeMockRes();
    await handleAudioRequest(req, res.res, audioRoot);
    await res.done;
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-type"]).toBe("audio/mpeg");
    expect(res.body.length).toBe(0);
  });

  it("serves the same existing wav artifact over HEAD and GET", async () => {
    const wavRoute = `${AUDIO_ROUTE_PREFIX}${SESSION_ID}/${GOOD_WAV_FILE}`;

    const headReq = makeMockReq(wavRoute, "HEAD");
    const headRes = makeMockRes();
    await handleAudioRequest(headReq, headRes.res, audioRoot);
    await headRes.done;

    const getReq = makeMockReq(wavRoute, "GET");
    const getRes = makeMockRes();
    await handleAudioRequest(getReq, getRes.res, audioRoot);
    await getRes.done;

    expect(headRes.statusCode).toBe(200);
    expect(getRes.statusCode).toBe(200);
    expect(headRes.headers["content-type"]).toBe("audio/wav");
    expect(getRes.headers["content-type"]).toBe("audio/wav");
    expect(headRes.headers["content-length"]).toBe(getRes.headers["content-length"]);
    expect(headRes.body.length).toBe(0);
    expect(getRes.body.length).toBe(4);
  });

  it("405 on POST", async () => {
    const req = makeMockReq(`${AUDIO_ROUTE_PREFIX}${SESSION_ID}/${GOOD_FILE}`, "POST");
    const res = makeMockRes();
    await handleAudioRequest(req, res.res, audioRoot);
    await res.done;
    expect(res.statusCode).toBe(405);
    expect(res.headers["allow"]).toMatch(/GET/);
  });

  it("400 for malformed URL (too few segments)", async () => {
    const req = makeMockReq(`${AUDIO_ROUTE_PREFIX}onlyone`);
    const res = makeMockRes();
    await handleAudioRequest(req, res.res, audioRoot);
    await res.done;
    expect(res.statusCode).toBe(400);
  });

  it("400 for disallowed sessionId characters", async () => {
    const req = makeMockReq(`${AUDIO_ROUTE_PREFIX}has%20space/t.mp3`);
    const res = makeMockRes();
    await handleAudioRequest(req, res.res, audioRoot);
    await res.done;
    // '%' passes current regex but is caught by SAFE_SESSION_ID_RE? Actually the URL
    // is not decoded here, so "has%20space" contains '%', which fails the regex.
    expect(res.statusCode).toBe(400);
  });

  it("400 when filename extension is disallowed", async () => {
    const req = makeMockReq(`${AUDIO_ROUTE_PREFIX}${SESSION_ID}/a.exe`);
    const res = makeMockRes();
    await handleAudioRequest(req, res.res, audioRoot);
    await res.done;
    expect(res.statusCode).toBe(400);
  });

  it("400 rejects dot-dot path traversal in sessionId", async () => {
    const req = makeMockReq(`${AUDIO_ROUTE_PREFIX}../secret.txt/x.mp3`);
    const res = makeMockRes();
    await handleAudioRequest(req, res.res, audioRoot);
    await res.done;
    // Parsed into sessionId="..", filename="secret.txt"? Actually split on "/"
    // gives [..", "secret.txt", "x.mp3"] → malformed (3 segments) → 400.
    expect(res.statusCode).toBe(400);
  });

  it("404 when session dir exists but file is missing", async () => {
    const req = makeMockReq(`${AUDIO_ROUTE_PREFIX}${SESSION_ID}/missing.mp3`);
    const res = makeMockRes();
    await handleAudioRequest(req, res.res, audioRoot);
    await res.done;
    expect(res.statusCode).toBe(404);
  });

  it("404 when session dir doesn't exist at all", async () => {
    const req = makeMockReq(`${AUDIO_ROUTE_PREFIX}nonexistent-session/x.mp3`);
    const res = makeMockRes();
    await handleAudioRequest(req, res.res, audioRoot);
    await res.done;
    expect(res.statusCode).toBe(404);
  });

  it("serves audio only from the configured audio root (proves isolation)", async () => {
    // Pre-plant a mp3 OUTSIDE audioRoot at tmpRoot/decoy.mp3; if the route ever
    // served it we'd see 200. With regex + prefix check, we should see 404.
    await writeFile(join(tmpRoot, "decoy.mp3"), "LEAKED");
    // Even though the real absolute path tmpRoot/decoy.mp3 exists, we can never
    // address it through the audio route because its sessionId would have to be
    // `..` and the filename plain — but `..` is rejected as bad_request.
    const req = makeMockReq(`${AUDIO_ROUTE_PREFIX}../decoy.mp3/x.mp3`);
    const res = makeMockRes();
    await handleAudioRequest(req, res.res, audioRoot);
    await res.done;
    // Two-segment check fails → 400 (three parts after split).
    expect(res.statusCode).toBe(400);
    // And with a correctly shaped attack (two parts), the regex blocks it.
    const req2 = makeMockReq(`${AUDIO_ROUTE_PREFIX}..%2Fdecoy/x.mp3`);
    const res2 = makeMockRes();
    await handleAudioRequest(req2, res2.res, audioRoot);
    await res2.done;
    expect(res2.statusCode).toBe(400);
  });

  it("strips query string before matching", async () => {
    const req = makeMockReq(`${AUDIO_ROUTE_PREFIX}${SESSION_ID}/${GOOD_FILE}?v=1`);
    const res = makeMockRes();
    await handleAudioRequest(req, res.res, audioRoot);
    await res.done;
    expect(res.statusCode).toBe(200);
  });

  it("resolves paths under the configured root (regression guard)", async () => {
    // Sanity check that the audioRoot we computed is what we wrote into.
    const expected = resolve(audioRoot, SESSION_ID, GOOD_FILE);
    const out = resolveAudioFilePath({
      sessionId: SESSION_ID,
      filename: GOOD_FILE,
      audioRootDir: audioRoot,
    });
    expect(out.status).toBe("ok");
    if (out.status === "ok") {
      expect(out.absolutePath).toBe(expected);
    }
  });
});
