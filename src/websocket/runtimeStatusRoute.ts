import type { IncomingMessage, ServerResponse } from "node:http";

export const DEBUG_RUNTIME_STATUS_PREFIX = "/debug/runtime-status";

type FetchLike = (url: string, init?: { method?: string }) => Promise<{
  status: number;
  ok?: boolean;
}>;

type EnvLike = Record<string, string | undefined>;

export type DebugRuntimeLatencySource = {
  available: boolean;
  reason?: string;
  speechEndToAsrFinalMs?: {
    latest?: number | null;
    p50?: number | null;
    p95?: number | null;
  };
};

export type DebugRuntimeStatusSource = {
  currentSessionId?: string | null;
  captureId?: string | null;
  generation?: number | null;
  turnCount?: number | null;
  playbackRecordsCount?: number | null;
  latestAudioUri?: string | null;
  latestAudioStatus?: number | null;
  latestAudioContentType?: string | null;
  latency?: DebugRuntimeLatencySource | null;
  safetyMode?: string | null;
  degradedReason?: string | null;
  lastSnapshotAt?: number | null;
};

export type DebugRuntimeProviderStatus = {
  provider: string;
  health: "configured" | "degraded" | "ok" | "unknown";
  target?: string;
  targetLabel?: string;
  model?: string;
  primaryModel?: string;
  escalationModel?: string;
  utilityModel?: string;
  lastProbeStatus?: number | null;
  lastProbeAt?: number | null;
  error?: string | null;
  reason?: string;
};

export type DebugRuntimeStatus = {
  version: "debug-runtime-status-v1";
  reportedAt: number;
  runtime: {
    status: "healthy" | "unknown";
    pid: number;
    uptimeMs: number;
    commit: string | null;
    mode: string | null;
    lastSnapshotAt: number | null;
    lastSnapshotAgeMs: number | null;
    reason?: string;
  };
  providers: {
    asr: DebugRuntimeProviderStatus;
    tts: DebugRuntimeProviderStatus;
    llm: DebugRuntimeProviderStatus;
  };
  session: {
    sessionId: string | null;
    captureId: string | null;
    generation: number | null;
    turnCount: number | null;
    playbackRecordsCount: number | null;
    reason?: string;
  };
  voice: {
    mode: "audio artifact transport";
    autoPlaybackArmed: boolean | null;
    waveformState: string | null;
    latestAudioUri: string | null;
    latestAudioStatus: number | null;
    latestAudioContentType: string | null;
    reason?: string;
  };
  latency: DebugRuntimeLatencySource;
  safety: {
    mode: string;
    degradedReason: string | null;
  };
};

type BuildDebugRuntimeStatusOptions = {
  env?: EnvLike;
  fetchImpl?: FetchLike;
  now?: number;
  source?: DebugRuntimeStatusSource;
};

type ProbeCacheEntry = {
  at: number;
  health: "degraded" | "ok";
  status: number | null;
  error: string | null;
};

const PROBE_CACHE_TTL_MS = 5000;
const probeCache = new Map<string, ProbeCacheEntry>();

function envValue(env: EnvLike, key: string, fallback = ""): string {
  const value = env[key];
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function envBool(env: EnvLike, key: string): boolean {
  return envValue(env, key).toLowerCase() === "true";
}

function joinUrl(base: string, path: string): string {
  const cleanBase = base.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

function sanitizedError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "unknown_error");
  return raw.replace(/(api[_-]?key|token|secret)=([^&\s]+)/gi, "$1=redacted");
}

async function probeHealth(
  fetchImpl: FetchLike | undefined,
  probeUrl: string | undefined,
  now: number,
): Promise<Pick<DebugRuntimeProviderStatus, "health" | "lastProbeAt" | "lastProbeStatus" | "error">> {
  if (!probeUrl) return { health: "configured", lastProbeAt: null, lastProbeStatus: null, error: null };
  if (!fetchImpl) return { health: "unknown", lastProbeAt: null, lastProbeStatus: null, error: "unknown — provider probe not run yet" };

  const cached = probeCache.get(probeUrl);
  if (cached && now - cached.at < PROBE_CACHE_TTL_MS) {
    return {
      health: cached.health,
      lastProbeAt: cached.at,
      lastProbeStatus: cached.status,
      error: cached.error,
    };
  }

  try {
    const response = await fetchImpl(probeUrl, { method: "GET" });
    const ok = typeof response.ok === "boolean" ? response.ok : response.status >= 200 && response.status < 300;
    const entry: ProbeCacheEntry = {
      at: now,
      health: ok ? "ok" : "degraded",
      status: response.status,
      error: ok ? null : `HTTP ${response.status}`,
    };
    probeCache.set(probeUrl, entry);
    return {
      health: entry.health,
      lastProbeAt: entry.at,
      lastProbeStatus: entry.status,
      error: entry.error,
    };
  } catch (error) {
    const entry: ProbeCacheEntry = {
      at: now,
      health: "degraded",
      status: null,
      error: sanitizedError(error),
    };
    probeCache.set(probeUrl, entry);
    return {
      health: entry.health,
      lastProbeAt: entry.at,
      lastProbeStatus: entry.status,
      error: entry.error,
    };
  }
}

async function buildAsrProviderStatus(env: EnvLike, fetchImpl: FetchLike | undefined, now: number): Promise<DebugRuntimeProviderStatus> {
  const configured = envValue(env, "ASR_PROVIDER", "mock").toLowerCase();
  if (configured === "sensevoice") {
    const enabled = envBool(env, "JOI_SENSEVOICE_ASR_ENABLED");
    const base = envValue(env, "SENSEVOICE_ASR_BASE_URL", "http://127.0.0.1:18900");
    const endpoint = envValue(env, "SENSEVOICE_ASR_ENDPOINT_PATH", "/recognize");
    const target = joinUrl(base, endpoint);
    if (!enabled) {
      return {
        provider: "sensevoice",
        target,
        health: "degraded",
        lastProbeAt: null,
        lastProbeStatus: null,
        error: "JOI_SENSEVOICE_ASR_ENABLED is not true",
      };
    }
    return {
      provider: "sensevoice",
      target,
      ...(await probeHealth(fetchImpl, joinUrl(base, "/health"), now)),
    };
  }

  return {
    provider: configured || "mock",
    targetLabel: configured === "mock" ? "in-process mock ASR provider" : "configured ASR provider",
    health: "configured",
    lastProbeAt: null,
    lastProbeStatus: null,
    error: null,
  };
}

async function buildTtsProviderStatus(env: EnvLike, fetchImpl: FetchLike | undefined, now: number): Promise<DebugRuntimeProviderStatus> {
  const configured = envValue(env, "TTS_PROVIDER", "mock").toLowerCase();
  if (configured === "cosyvoice") {
    const enabled = envBool(env, "JOI_COSYVOICE_TTS_ENABLED");
    const base = envValue(env, "COSYVOICE_TTS_BASE_URL", "http://127.0.0.1:8897");
    const endpoint = envValue(env, "COSYVOICE_TTS_ENDPOINT_PATH", "/synthesize");
    const target = joinUrl(base, endpoint);
    if (!enabled) {
      return {
        provider: "cosyvoice",
        target,
        health: "degraded",
        lastProbeAt: null,
        lastProbeStatus: null,
        error: "JOI_COSYVOICE_TTS_ENABLED is not true",
      };
    }
    return {
      provider: "cosyvoice",
      target,
      ...(await probeHealth(fetchImpl, joinUrl(base, "/health"), now)),
    };
  }

  if (configured === "real") {
    return {
      provider: "real",
      targetLabel: "configured external TTS provider",
      health: "configured",
      lastProbeAt: null,
      lastProbeStatus: null,
      error: null,
    };
  }

  return {
    provider: configured || "mock",
    targetLabel: configured === "mock" ? "in-process mock TTS provider" : "configured TTS provider",
    health: "configured",
    lastProbeAt: null,
    lastProbeStatus: null,
    error: null,
  };
}

function buildLlmProviderStatus(env: EnvLike): DebugRuntimeProviderStatus {
  const configured = envValue(env, "LLM_PROVIDER", "mock").toLowerCase();
  if (configured === "real") {
    const primaryModel = envValue(env, "LLM_MODEL", "gpt-4o");
    const escalationModel = envValue(env, "ESCALATION_MODEL", primaryModel);
    const utilityModel = envValue(env, "UTILITY_MODEL", "gpt-4o-mini");
    return {
      provider: "real",
      targetLabel: "configured real provider",
      model: primaryModel,
      primaryModel,
      escalationModel,
      utilityModel,
      health: "configured",
      lastProbeAt: null,
      lastProbeStatus: null,
      error: null,
    };
  }
  return {
    provider: configured || "mock",
    targetLabel: configured === "mock" ? "in-process mock LLM provider" : "configured LLM provider",
    health: "configured",
    lastProbeAt: null,
    lastProbeStatus: null,
    error: null,
  };
}

export async function buildDebugRuntimeStatus(options: BuildDebugRuntimeStatusOptions = {}): Promise<DebugRuntimeStatus> {
  const env = options.env ?? process.env;
  const source = options.source ?? {};
  const now = options.now ?? Date.now();
  const lastSnapshotAt = typeof source.lastSnapshotAt === "number" ? source.lastSnapshotAt : null;
  const hasRuntimeSource = Boolean(source.currentSessionId || lastSnapshotAt);
  const latency = source.latency?.available
    ? source.latency
    : { available: false, reason: "unknown — no latency source exists" };
  const latestAudioUri = source.latestAudioUri || null;

  return {
    version: "debug-runtime-status-v1",
    reportedAt: now,
    runtime: {
      status: hasRuntimeSource ? "healthy" : "unknown",
      pid: process.pid,
      uptimeMs: Math.round(process.uptime() * 1000),
      commit: envValue(env, "GIT_COMMIT") || null,
      mode: envValue(env, "MODE") || null,
      lastSnapshotAt,
      lastSnapshotAgeMs: lastSnapshotAt ? Math.max(0, now - lastSnapshotAt) : null,
      ...(hasRuntimeSource ? {} : { reason: "unknown — no debug_snapshot received" }),
    },
    providers: {
      asr: await buildAsrProviderStatus(env, options.fetchImpl, now),
      tts: await buildTtsProviderStatus(env, options.fetchImpl, now),
      llm: buildLlmProviderStatus(env),
    },
    session: {
      sessionId: source.currentSessionId || null,
      captureId: source.captureId || null,
      generation: typeof source.generation === "number" ? source.generation : null,
      turnCount: typeof source.turnCount === "number" ? source.turnCount : null,
      playbackRecordsCount: typeof source.playbackRecordsCount === "number" ? source.playbackRecordsCount : null,
      ...(source.currentSessionId ? {} : { reason: "unknown — no debug_snapshot received" }),
    },
    voice: {
      mode: "audio artifact transport",
      autoPlaybackArmed: null,
      waveformState: null,
      latestAudioUri,
      latestAudioStatus: typeof source.latestAudioStatus === "number" ? source.latestAudioStatus : null,
      latestAudioContentType: source.latestAudioContentType || null,
      ...(latestAudioUri ? {} : { reason: "unknown — latest audio artifact not available" }),
    },
    latency,
    safety: {
      mode: source.safetyMode || "idle",
      degradedReason: source.degradedReason || null,
    },
  };
}

export async function handleDebugRuntimeStatusRequest(
  req: IncomingMessage,
  res: ServerResponse,
  options: BuildDebugRuntimeStatusOptions = {},
): Promise<boolean> {
  const requestUrl = new URL(req.url ?? "/", "http://127.0.0.1");
  if (requestUrl.pathname !== DEBUG_RUNTIME_STATUS_PREFIX) return false;

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, {
      "content-type": "application/json; charset=utf-8",
      allow: "GET, HEAD",
      "cache-control": "no-store",
    });
    res.end(JSON.stringify({ error: "method_not_allowed" }));
    return true;
  }

  const status = await buildDebugRuntimeStatus(options);
  const body = JSON.stringify(status);
  res.writeHead(200, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(req.method === "HEAD" ? undefined : body);
  return true;
}
