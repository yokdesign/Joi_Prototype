import { mkdir, appendFile, writeFile, readFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { EventEnvelope, SessionRecord, TurnMetrics } from "../types.js";
import type {
  EventLogRecord,
  MetricsLogRecord,
  MetricsPayload,
  RunArtifactBundle,
  RunMeta,
  SnapshotLogRecord
} from "./logTypes.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ARTIFACTS_ROOT = join(__dirname, "../../artifacts/runs");

export class RunRecorder {
  readonly runId: string;
  readonly runDir: string;
  private readonly eventsPath: string;
  private readonly metricsPath: string;
  private readonly snapshotsPath: string;
  private readonly metaPath: string;
  private readonly sessions = new Set<string>();
  private readonly modes = new Set<string>();
  private queue: Promise<void>;

  constructor(private readonly project = "Joi_Prototype") {
    this.runId = createRunId();
    this.runDir = join(ARTIFACTS_ROOT, this.runId);
    this.eventsPath = join(this.runDir, "events.jsonl");
    this.metricsPath = join(this.runDir, "metrics.jsonl");
    this.snapshotsPath = join(this.runDir, "snapshots.jsonl");
    this.metaPath = join(this.runDir, "meta.json");
    this.queue = this.initialize();
  }

  recordEvent(envelope: EventEnvelope): void {
    this.sessions.add(envelope.session_id);
    this.enqueue(async () => {
      const record: EventLogRecord = {
        kind: "event",
        runId: this.runId,
        loggedAt: Date.now(),
        envelope
      };
      await appendJsonLine(this.eventsPath, record);
      await this.writeMeta();
    });
  }

  recordMetrics(sessionId: string, payload: MetricsPayload): void {
    this.sessions.add(sessionId);
    this.enqueue(async () => {
      const record: MetricsLogRecord = {
        kind: "metrics",
        runId: this.runId,
        loggedAt: Date.now(),
        sessionId,
        payload
      };
      await appendJsonLine(this.metricsPath, record);
      await this.writeMeta();
    });
  }

  recordSnapshot(sessionId: string, reason: string, snapshot: SessionRecord): void {
    this.sessions.add(sessionId);
    this.modes.add(snapshot.mode);
    this.enqueue(async () => {
      const record: SnapshotLogRecord = {
        kind: "snapshot",
        runId: this.runId,
        loggedAt: Date.now(),
        sessionId,
        reason,
        snapshot
      };
      await appendJsonLine(this.snapshotsPath, record);
      await this.writeMeta();
    });
  }

  async close(): Promise<void> {
    await this.queue;
    await this.writeMeta();
  }

  private async initialize(): Promise<void> {
    try {
      await mkdir(this.runDir, { recursive: true });
      await this.writeMeta();
    } catch (err) {
      console.error(`[RunRecorder] initialize failed:`, err instanceof Error ? err.message : err);
    }
  }

  private enqueue(operation: () => Promise<void>): void {
    this.queue = this.queue.then(operation);
  }

  private async writeMeta(): Promise<void> {
    try {
      const meta: RunMeta = {
        runId: this.runId,
        createdAt: Number(this.runId.split("-")[0]),
        project: this.project,
        modes: Array.from(this.modes.values()).sort(),
        sessions: Array.from(this.sessions.values()).sort()
      };
      await writeFile(this.metaPath, JSON.stringify(meta, null, 2), "utf8");
    } catch (err) {
      console.error(`[RunRecorder] writeMeta failed:`, err instanceof Error ? err.message : err);
    }
  }
}

export async function loadRunArtifactBundle(runId: string): Promise<RunArtifactBundle> {
  const runDir = join(ARTIFACTS_ROOT, runId);
  const [metaRaw, eventsRaw, metricsRaw, snapshotsRaw] = await Promise.all([
    readFile(join(runDir, "meta.json"), "utf8"),
    safeRead(join(runDir, "events.jsonl")),
    safeRead(join(runDir, "metrics.jsonl")),
    safeRead(join(runDir, "snapshots.jsonl"))
  ]);

  const meta = JSON.parse(metaRaw) as RunMeta;
  const events = parseJsonLines<EventLogRecord>(eventsRaw);
  const metrics = parseJsonLines<MetricsLogRecord>(metricsRaw);
  const snapshots = parseJsonLines<SnapshotLogRecord>(snapshotsRaw);

  // M2: Sort events by clock_ms for strict replay ordering (05_Sync_Clock §7.3)
  events.sort((a, b) => (a.envelope.clock_ms ?? 0) - (b.envelope.clock_ms ?? 0));
  const latestSnapshotBySession = new Map<string, SessionRecord>();
  const latestTurnMetrics = new Map<string, TurnMetrics>();

  for (const entry of snapshots) {
    latestSnapshotBySession.set(entry.sessionId, entry.snapshot);
    for (const turn of entry.snapshot.turns) {
      latestTurnMetrics.set(`${entry.sessionId}:${turn.turnId}`, turn.metrics);
    }
  }

  return {
    meta,
    events,
    metrics,
    snapshots,
    latestSnapshotBySession,
    latestTurnMetrics
  };
}

export async function findLatestRunId(requireSessions = false): Promise<string | undefined> {
  const metas = await listRunMetas(requireSessions ? 50 : 1);
  return (requireSessions ? metas.find((meta) => meta.sessions.length > 0) : metas[0])?.runId;
}

export async function listRunMetas(limit = 20): Promise<RunMeta[]> {
  try {
    const entries = await readdir(ARTIFACTS_ROOT, { withFileTypes: true });
    const runIds = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
      .reverse()
      .slice(0, Math.max(1, limit));

    const metas = await Promise.all(
      runIds.map(async (runId) => {
        try {
          const metaRaw = await readFile(join(ARTIFACTS_ROOT, runId, "meta.json"), "utf8");
          return JSON.parse(metaRaw) as RunMeta;
        } catch {
          return undefined;
        }
      })
    );

    return metas
      .filter((meta): meta is RunMeta => Boolean(meta))
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

async function safeRead(path: string): Promise<string> {
  try {
    return await readFile(path, "utf8");
  } catch {
    return "";
  }
}

async function appendJsonLine(path: string, value: unknown): Promise<void> {
  try {
    await appendFile(path, `${JSON.stringify(value)}\n`, "utf8");
  } catch (err) {
    // H2: Recording failure must never crash the main flow — log and continue
    console.error(`[RunRecorder] appendFile failed for ${path}:`, err instanceof Error ? err.message : err);
  }
}

function parseJsonLines<T>(raw: string): T[] {
  return raw
    .split(/\n/u)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as T);
}

function createRunId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
