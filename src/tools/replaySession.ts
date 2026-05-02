import type { EventEnvelope } from "../types.js";
import { findLatestRunId, loadRunArtifactBundle } from "../logging/runRecorder.js";
import type { MetricsPayload, ReplaySessionSummary, ReplayTurnSummary, RunArtifactBundle } from "../logging/logTypes.js";

export function buildReplaySummary(bundle: RunArtifactBundle, sessionId: string): ReplaySessionSummary {
  const eventEntries = bundle.events.filter((entry) => entry.envelope.session_id === sessionId);
  const metricEntries = bundle.metrics.filter((entry) => entry.sessionId === sessionId);
  const snapshotEntries = bundle.snapshots.filter((entry) => entry.sessionId === sessionId);
  const latestSnapshot = bundle.latestSnapshotBySession.get(sessionId);
  const turnIds = new Set<string>();

  for (const entry of eventEntries) {
    if (entry.envelope.turn_id) turnIds.add(entry.envelope.turn_id);
  }
  for (const entry of metricEntries) {
    turnIds.add(entry.payload.turnId);
  }
  for (const turn of latestSnapshot?.turns ?? []) {
    turnIds.add(turn.turnId);
  }

  const turns: ReplayTurnSummary[] = Array.from(turnIds.values()).map((turnId) => {
    const latestTurn = latestSnapshot?.turns.find((turn) => turn.turnId === turnId);
    return {
      turnId,
      traceId: latestTurn?.traceId,
      status: latestTurn?.status,
      events: eventEntries
        .map((entry) => entry.envelope)
        .filter((envelope) => envelope.turn_id === turnId)
        .sort((a, b) => a.timestamp_ms - b.timestamp_ms),
      metrics: dedupeMetrics(metricEntries.filter((entry) => entry.payload.turnId === turnId))
    };
  });

  const sortedTurns = turns.sort((a, b) => {
    const aTs = a.events[0]?.timestamp_ms ?? 0;
    const bTs = b.events[0]?.timestamp_ms ?? 0;
    return aTs - bTs;
  });

  const timeline = eventEntries
    .map((e) => e.envelope)
    .sort((a, b) => a.timestamp_ms - b.timestamp_ms)
    .map((e) => ({
      t: e.timestamp_ms,
      event: e.event_name,
      turn: e.turn_id,
      producer: e.producer,
    }));

  return {
    runId: bundle.meta.runId,
    sessionId,
    eventCount: eventEntries.length,
    metricsCount: metricEntries.length,
    snapshotCount: snapshotEntries.length,
    turns: sortedTurns,
    timeline,
    latestSnapshot
  };
}

function dedupeMetrics(entries: Array<{ payload: MetricsPayload; sessionId: string }>): Array<MetricsPayload & { sessionId: string }> {
  const latestByTurn = new Map<string, MetricsPayload & { sessionId: string }>();
  for (const entry of entries) {
    latestByTurn.set(entry.payload.turnId, { sessionId: entry.sessionId, ...entry.payload });
  }
  return Array.from(latestByTurn.values());
}

async function main(): Promise<void> {
  const runId = process.argv[2] ?? (await findLatestRunId());
  const sessionId = process.argv[3];
  if (!runId) throw new Error("missing_run_id");
  const bundle = await loadRunArtifactBundle(runId);
  const targetSessionId = sessionId ?? bundle.meta.sessions[0];
  if (!targetSessionId) throw new Error("missing_session_id");
  const summary = buildReplaySummary(bundle, targetSessionId);
  console.log(JSON.stringify(summary, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
