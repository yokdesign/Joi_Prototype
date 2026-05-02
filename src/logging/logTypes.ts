import type { EventEnvelope, SessionRecord, TurnMetrics } from "../types.js";

export type MetricsPayload = {
  turnId: string;
  eotDelayMs?: number;
  firstTokenDelayMs?: number;
  ttsFirstChunkDelayMs?: number;
  interruptDelayMs?: number;
  fallbackDelayMs?: number;
  backchannelDelayMs?: number;
  pauseFillDelayMs?: number;
};

export type RunMeta = {
  runId: string;
  createdAt: number;
  project: string;
  modes: string[];
  sessions: string[];
};

export type EventLogRecord = {
  kind: "event";
  runId: string;
  loggedAt: number;
  envelope: EventEnvelope;
};

export type MetricsLogRecord = {
  kind: "metrics";
  runId: string;
  loggedAt: number;
  sessionId: string;
  payload: MetricsPayload;
};

export type SnapshotLogRecord = {
  kind: "snapshot";
  runId: string;
  loggedAt: number;
  sessionId: string;
  reason: string;
  snapshot: SessionRecord;
};

export type ReplayTurnSummary = {
  turnId: string;
  traceId?: string;
  status?: string;
  events: EventEnvelope[];
  metrics: Array<MetricsPayload & { sessionId: string }>;
};

export type TimelineEntry = {
  t: number;
  event: string;
  turn?: string;
  producer: string;
};

export type ReplaySessionSummary = {
  runId: string;
  sessionId: string;
  eventCount: number;
  metricsCount: number;
  snapshotCount: number;
  turns: ReplayTurnSummary[];
  timeline?: TimelineEntry[];
  latestSnapshot?: SessionRecord;
};

export type KpiSummary = {
  runId: string;
  sampleCount: number;
  turnCount: number;
  fallbackCount: number;
  errorCount: number;
  backchannelTriggeredCount: number;
  backchannelSuppressedCount: number;
  pauseFillTriggeredCount: number;
  pauseFillSuppressedCount: number;
  interruptCompletedCount: number;
  completedTurnCount: number;
  interruptedTurnCount: number;
  ratios: {
    interruptedCompletedRatio?: number;
    fallbackRate?: number;
    backchannelTriggerRate?: number;
    backchannelSuppressRate?: number;
  };
  kpis: {
    bargeInDelayMs: DelaySummary;
    backchannelDelayMs: DelaySummary;
    fallbackDelayMs: DelaySummary;
  };
};

export type DelaySummary = {
  count: number;
  p50?: number;
  p95?: number;
  p99?: number;
  pass?: boolean;
  thresholdMs?: number;
};

export type RunArtifactBundle = {
  meta: RunMeta;
  events: EventLogRecord[];
  metrics: MetricsLogRecord[];
  snapshots: SnapshotLogRecord[];
  latestSnapshotBySession: Map<string, SessionRecord>;
  latestTurnMetrics: Map<string, TurnMetrics>;
};
