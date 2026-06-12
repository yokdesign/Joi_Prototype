import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable, Writable } from "node:stream";
import type { IncomingMessage, ServerResponse } from "node:http";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  OWNER_CONTINUOUS_EXPORT_PREFIX,
  handleOwnerContinuousExportRequest,
} from "../../src/websocket/ownerContinuousExportRoute.js";

interface MockResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: Buffer;
  res: ServerResponse;
  done: Promise<void>;
}

function makeMockReq(
  url: string,
  method: "GET" | "HEAD" | "POST" | "PUT" | "DELETE" = "GET",
  body?: unknown,
): IncomingMessage {
  const chunks = body === undefined ? [] : [Buffer.from(typeof body === "string" ? body : JSON.stringify(body))];
  const req = Readable.from(chunks) as unknown as IncomingMessage;
  req.url = url;
  req.method = method;
  req.headers = body === undefined ? {} : { "content-type": "application/json" };
  return req;
}

function makeMockRes(): MockResponse {
  const chunks: Buffer[] = [];
  let doneResolve: (() => void) | undefined;
  const done = new Promise<void>((resolve) => { doneResolve = resolve; });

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
      for (const [key, value] of Object.entries(headers)) state.headers[key.toLowerCase()] = String(value);
    }
    return writable;
  }) as unknown as ServerResponse["writeHead"];

  const origEnd = writable.end.bind(writable);
  writable.end = ((chunk?: unknown) => {
    if (chunk !== undefined) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    }
    state.body = Buffer.concat(chunks);
    doneResolve?.();
    return origEnd();
  }) as unknown as ServerResponse["end"];

  writable.on("finish", () => {
    state.body = Buffer.concat(chunks);
    doneResolve?.();
  });

  return state;
}

function parseBody(res: MockResponse) {
  return JSON.parse(res.body.toString("utf8"));
}

type ExportPayloads = {
  transcript: Record<string, unknown>;
  log: { playbackRecords: Array<Record<string, unknown>>; [key: string]: unknown };
  latency: Record<string, unknown>;
  downlink: Record<string, unknown>;
};

type ExportBundle = {
  version: string;
  sessionId: string;
  captureId: string;
  reason: string;
  exportedAt: number;
  payloads: ExportPayloads;
};

function exportBundle(overrides: Partial<ExportBundle> = {}): ExportBundle {
  return {
    version: "owner-continuous-auto-export-bundle-v1",
    sessionId: "debug-test",
    captureId: "capture-1",
    reason: "turn_finished",
    exportedAt: 1781111111000,
    payloads: {
      transcript: {
        version: "owner-continuous-voice-v0-client-v1",
        turnTranscripts: [
          {
            turnId: "turn-1",
            transcriptTextFinal: "Owner test final",
            assistantText: "JOI reply",
            playbackEndReason: "playback_end_natural",
            status: "completed",
          },
        ],
      },
      log: {
        version: "owner-continuous-voice-v0-client-v1",
        logs: [
          { event: "tts_audio_uri_received" },
          { event: "audio_download_ready" },
          { event: "playback_record_start" },
          { event: "playback_start" },
          { event: "playback_end_natural" },
        ],
        playbackRecords: [
          {
            turnId: "turn-1",
            audioUri: "/audio/tts-audio/debug-test/turn-1.wav",
            played: true,
            startedAt: 10,
            endedAt: 20,
            playbackEndReason: "playback_end_natural",
          },
        ],
        turnTranscripts: [],
      },
      latency: {
        version: "realtime-latency-v1",
        marks: [{ name: "playback_start", at: 10 }],
      },
      downlink: {
        version: "debug-console-downlink-lag-v1",
        report: { snapshotBytesRatio: 0.5 },
      },
    },
    ...overrides,
  };
}

let tmpRoot: string;

beforeEach(async () => {
  tmpRoot = await mkdtemp(join(tmpdir(), "joi-owner-export-test-"));
});

afterEach(async () => {
  await rm(tmpRoot, { recursive: true, force: true });
});

describe("handleOwnerContinuousExportRequest", () => {
  it("returns false for unrelated URLs", async () => {
    const req = makeMockReq("/api/runs");
    const res = makeMockRes();
    const handled = await handleOwnerContinuousExportRequest(req, res.res, tmpRoot);
    expect(handled).toBe(false);
    expect(res.statusCode).toBe(0);
  });

  it("writes the four export files and a latest manifest", async () => {
    const req = makeMockReq(OWNER_CONTINUOUS_EXPORT_PREFIX, "POST", exportBundle());
    const res = makeMockRes();
    const handled = await handleOwnerContinuousExportRequest(req, res.res, tmpRoot);
    expect(handled).toBe(true);
    await res.done;

    expect(res.statusCode).toBe(200);
    const manifest = parseBody(res);
    expect(manifest.version).toBe("owner-continuous-auto-export-v1");
    expect(manifest.sessionId).toBe("debug-test");
    expect(manifest.captureId).toBe("capture-1");
    expect(manifest.summary.turnCount).toBe(1);
    expect(manifest.summary.playbackRecordsCount).toBe(1);
    expect(manifest.summary.hasPlayedTrue).toBe(true);
    expect(manifest.summary.snapshotBytesRatio).toBe(0.5);
    expect(manifest.files.transcript.name).toBe("owner-continuous-voice-transcript-1781111111000.json");
    expect(manifest.files.log.name).toBe("owner-continuous-voice-log-1781111111000.json");
    expect(manifest.files.latency.name).toBe("realtime-latency-report-1781111111000.json");
    expect(manifest.files.downlink.name).toBe("downlink-lag-report-1781111111000.json");

    const transcript = JSON.parse(await readFile(manifest.files.transcript.path, "utf8"));
    const log = JSON.parse(await readFile(manifest.files.log.path, "utf8"));
    const latest = JSON.parse(await readFile(join(tmpRoot, "latest", "manifest.json"), "utf8"));
    expect(transcript.turnTranscripts[0].transcriptTextFinal).toBe("Owner test final");
    expect(log.playbackRecords[0].audioUri).toBe("/audio/tts-audio/debug-test/turn-1.wav");
    expect(latest.files.log.path).toBe(manifest.files.log.path);
  });

  it("serves the latest manifest and latest JSON files over GET", async () => {
    const postReq = makeMockReq(OWNER_CONTINUOUS_EXPORT_PREFIX, "POST", exportBundle());
    const postRes = makeMockRes();
    await handleOwnerContinuousExportRequest(postReq, postRes.res, tmpRoot);
    await postRes.done;

    const manifestReq = makeMockReq(`${OWNER_CONTINUOUS_EXPORT_PREFIX}/latest`);
    const manifestRes = makeMockRes();
    await handleOwnerContinuousExportRequest(manifestReq, manifestRes.res, tmpRoot);
    await manifestRes.done;
    expect(manifestRes.statusCode).toBe(200);
    expect(parseBody(manifestRes).http.log).toBe(`${OWNER_CONTINUOUS_EXPORT_PREFIX}/latest/log`);

    for (const kind of ["transcript", "log", "latency", "downlink"]) {
      const req = makeMockReq(`${OWNER_CONTINUOUS_EXPORT_PREFIX}/latest/${kind}`);
      const res = makeMockRes();
      await handleOwnerContinuousExportRequest(req, res.res, tmpRoot);
      await res.done;
      expect(res.statusCode).toBe(200);
      expect(() => parseBody(res)).not.toThrow();
    }
  });

  it("updates latest manifest when a newer export arrives", async () => {
    const firstReq = makeMockReq(OWNER_CONTINUOUS_EXPORT_PREFIX, "POST", exportBundle());
    const firstRes = makeMockRes();
    await handleOwnerContinuousExportRequest(firstReq, firstRes.res, tmpRoot);
    await firstRes.done;

    const secondPayloads = exportBundle().payloads;
    const second = exportBundle({
      captureId: "capture-2",
      exportedAt: 1781111116000,
      payloads: {
        ...secondPayloads,
        transcript: {
          version: "owner-continuous-voice-v0-client-v1",
          turnTranscripts: [{ turnId: "turn-1" }, { turnId: "turn-2" }],
        },
      },
    });
    const secondReq = makeMockReq(OWNER_CONTINUOUS_EXPORT_PREFIX, "POST", second);
    const secondRes = makeMockRes();
    await handleOwnerContinuousExportRequest(secondReq, secondRes.res, tmpRoot);
    await secondRes.done;

    const latest = JSON.parse(await readFile(join(tmpRoot, "latest", "manifest.json"), "utf8"));
    expect(latest.captureId).toBe("capture-2");
    expect(latest.summary.turnCount).toBe(2);
    expect(latest.files.transcript.name).toBe("owner-continuous-voice-transcript-1781111116000.json");
  });

  it("strips raw audio-like payload fields while preserving audioUri metadata", async () => {
    const bundle = exportBundle();
    const record = bundle.payloads.log.playbackRecords[0];
    record.pcm16Base64 = "AAAA";
    record.audioBase64 = "BBBB";
    record.rawAudio = [1, 2, 3];
    record.audioBlob = "blob";
    record.nested = { audioData: "CCCC", audioUri: "/audio/tts-audio/debug-test/nested.wav" };

    const req = makeMockReq(OWNER_CONTINUOUS_EXPORT_PREFIX, "POST", bundle);
    const res = makeMockRes();
    await handleOwnerContinuousExportRequest(req, res.res, tmpRoot);
    await res.done;

    const manifest = parseBody(res);
    const savedLog = await readFile(manifest.files.log.path, "utf8");
    expect(savedLog).toContain("audioUri");
    expect(savedLog).toContain("/audio/tts-audio/debug-test/turn-1.wav");
    expect(savedLog).not.toContain("pcm16Base64");
    expect(savedLog).not.toContain("audioBase64");
    expect(savedLog).not.toContain("rawAudio");
    expect(savedLog).not.toContain("audioBlob");
    expect(savedLog).not.toContain("audioData");
  });
});
