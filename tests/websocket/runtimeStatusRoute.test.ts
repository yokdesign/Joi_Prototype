import { Readable, Writable } from "node:stream";
import type { IncomingMessage, ServerResponse } from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEBUG_RUNTIME_STATUS_PREFIX,
  buildDebugRuntimeStatus,
  handleDebugRuntimeStatusRequest,
} from "../../src/websocket/runtimeStatusRoute.js";

interface MockResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: Buffer;
  res: ServerResponse;
  done: Promise<void>;
}

function makeMockReq(url: string, method: "GET" | "HEAD" | "POST" = "GET"): IncomingMessage {
  const req = Readable.from([]) as unknown as IncomingMessage;
  req.url = url;
  req.method = method;
  req.headers = {};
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
  const state: MockResponse = { statusCode: 0, headers: {}, body: Buffer.alloc(0), res: writable, done };
  writable.writeHead = ((status: number, headers?: Record<string, string>) => {
    state.statusCode = status;
    if (headers) for (const [k, v] of Object.entries(headers)) state.headers[k.toLowerCase()] = String(v);
    return writable;
  }) as unknown as ServerResponse["writeHead"];
  const origEnd = writable.end.bind(writable);
  writable.end = ((chunk?: unknown) => {
    if (chunk !== undefined) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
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

const savedEnv: Record<string, string | undefined> = {};

function saveEnv(keys: string[]) {
  for (const key of keys) savedEnv[key] = process.env[key];
}

function restoreEnv() {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  for (const key of Object.keys(savedEnv)) delete savedEnv[key];
}

afterEach(() => {
  restoreEnv();
  vi.restoreAllMocks();
});

describe("buildDebugRuntimeStatus", () => {
  it("reports configured SenseVoice, CosyVoice, and real LLM without exposing secrets", async () => {
    saveEnv([
      "ASR_PROVIDER", "JOI_SENSEVOICE_ASR_ENABLED", "SENSEVOICE_ASR_BASE_URL",
      "TTS_PROVIDER", "JOI_COSYVOICE_TTS_ENABLED", "COSYVOICE_TTS_BASE_URL",
      "COSYVOICE_TTS_ENDPOINT_PATH", "LLM_PROVIDER", "LLM_MODEL", "ESCALATION_MODEL", "UTILITY_MODEL",
      "OPENAI_API_KEY", "OPENAI_BASE_URL",
    ]);
    process.env.ASR_PROVIDER = "sensevoice";
    process.env.JOI_SENSEVOICE_ASR_ENABLED = "true";
    process.env.SENSEVOICE_ASR_BASE_URL = "http://127.0.0.1:18900";
    process.env.TTS_PROVIDER = "cosyvoice";
    process.env.JOI_COSYVOICE_TTS_ENABLED = "true";
    process.env.COSYVOICE_TTS_BASE_URL = "http://127.0.0.1:18899";
    process.env.COSYVOICE_TTS_ENDPOINT_PATH = "/synthesize";
    process.env.LLM_PROVIDER = "real";
    process.env.LLM_MODEL = "openai/gpt-4o-2024-11-20";
    process.env.ESCALATION_MODEL = "openai/gpt-4.1-2025-04-14";
    process.env.UTILITY_MODEL = "openai/gpt-4o-mini";
    process.env.OPENAI_API_KEY = "redacted-test-key-should-not-appear";
    process.env.OPENAI_BASE_URL = "https://api.example.invalid/v1?api_key=secret";

    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const status = await buildDebugRuntimeStatus({
      fetchImpl,
      source: {
        currentSessionId: "debug-session",
        captureId: "capture-1",
        generation: 3,
        turnCount: 2,
        playbackRecordsCount: 1,
        latestAudioUri: "/audio/tts-audio/debug-session/turn.wav",
        latestAudioStatus: 200,
        latestAudioContentType: "audio/wav",
        latency: { available: true, speechEndToAsrFinalMs: { latest: 120, p50: 100, p95: 180 } },
        lastSnapshotAt: 1781111111000,
      },
    });

    expect(status.providers.asr.provider).toBe("sensevoice");
    expect(status.providers.asr.target).toBe("http://127.0.0.1:18900/recognize");
    expect(status.providers.asr.health).toBe("ok");
    expect(status.providers.tts.provider).toBe("cosyvoice");
    expect(status.providers.tts.target).toBe("http://127.0.0.1:18899/synthesize");
    expect(status.providers.tts.health).toBe("ok");
    expect(status.providers.llm.provider).toBe("real");
    expect(status.providers.llm.targetLabel).toBe("configured real provider");
    expect(status.providers.llm.model).toBe("openai/gpt-4o-2024-11-20");
    expect(status.providers.llm.primaryModel).toBe("openai/gpt-4o-2024-11-20");
    expect(status.providers.llm.escalationModel).toBe("openai/gpt-4.1-2025-04-14");
    expect(status.providers.llm.utilityModel).toBe("openai/gpt-4o-mini");
    expect(status.session.sessionId).toBe("debug-session");
    expect(status.voice.latestAudioUri).toBe("/audio/tts-audio/debug-session/turn.wav");
    expect(status.latency.speechEndToAsrFinalMs.latest).toBe(120);
    expect(JSON.stringify(status)).not.toContain("redacted-test-key-should-not-appear");
    expect(JSON.stringify(status)).not.toContain("api_key=secret");
    expect(JSON.stringify(status)).not.toContain("api.example.invalid");
  });

  it("keeps unknown fields explicit when no runtime source exists", async () => {
    const status = await buildDebugRuntimeStatus({ fetchImpl: vi.fn() });
    expect(status.runtime.status).toBe("unknown");
    expect(status.runtime.reason).toBe("unknown — no debug_snapshot received");
    expect(status.session.sessionId).toBe(null);
    expect(status.session.reason).toBe("unknown — no debug_snapshot received");
    expect(status.latency.available).toBe(false);
    expect(status.latency.reason).toBe("unknown — no latency source exists");
    expect(status.voice.latestAudioUri).toBe(null);
    expect(status.voice.reason).toBe("unknown — latest audio artifact not available");
  });
});

describe("handleDebugRuntimeStatusRequest", () => {
  it("returns false for unrelated URLs", async () => {
    const req = makeMockReq("/api/runs");
    const res = makeMockRes();
    const handled = await handleDebugRuntimeStatusRequest(req, res.res, { fetchImpl: vi.fn() });
    expect(handled).toBe(false);
    expect(res.statusCode).toBe(0);
  });

  it("serves runtime status JSON", async () => {
    const req = makeMockReq(DEBUG_RUNTIME_STATUS_PREFIX);
    const res = makeMockRes();
    const handled = await handleDebugRuntimeStatusRequest(req, res.res, {
      fetchImpl: vi.fn(async () => new Response("{}", { status: 200 })),
      source: { currentSessionId: "debug-session", turnCount: 1, playbackRecordsCount: 0 },
    });
    expect(handled).toBe(true);
    await res.done;
    expect(res.statusCode).toBe(200);
    const body = parseBody(res);
    expect(body.version).toBe("debug-runtime-status-v1");
    expect(body.session.sessionId).toBe("debug-session");
  });

  it("rejects non-GET methods", async () => {
    const req = makeMockReq(DEBUG_RUNTIME_STATUS_PREFIX, "POST");
    const res = makeMockRes();
    await handleDebugRuntimeStatusRequest(req, res.res, { fetchImpl: vi.fn() });
    await res.done;
    expect(res.statusCode).toBe(405);
  });
});
