import { HARD_KPIS } from "../config/phase1.js";
import { findLatestRunId, loadRunArtifactBundle } from "../logging/runRecorder.js";
import type { DelaySummary, EventLogRecord, KpiSummary, MetricsPayload, RunArtifactBundle } from "../logging/logTypes.js";

export function buildKpiSummary(bundle: RunArtifactBundle, sessionId?: string): KpiSummary {
  const events = bundle.events.filter((entry) => !sessionId || entry.envelope.session_id === sessionId);
  const metrics = bundle.metrics.filter((entry) => !sessionId || entry.sessionId === sessionId);
  const latestMetricsByTurn = new Map<string, MetricsPayload>();
  for (const entry of metrics) {
    latestMetricsByTurn.set(`${entry.sessionId}:${entry.payload.turnId}`, entry.payload);
  }

  const snapshots = Array.from(bundle.latestSnapshotBySession.entries())
    .filter(([id]) => !sessionId || id === sessionId)
    .map(([, snapshot]) => snapshot);
  const turns = snapshots.flatMap((snapshot) => snapshot.turns);

  const interruptValues = Array.from(latestMetricsByTurn.values())
    .map((payload) => payload.interruptDelayMs)
    .filter((value): value is number => typeof value === "number");
  const backchannelValues = Array.from(latestMetricsByTurn.values())
    .map((payload) => payload.backchannelDelayMs)
    .filter((value): value is number => typeof value === "number");
  const fallbackValues = Array.from(latestMetricsByTurn.values())
    .map((payload) => payload.fallbackDelayMs)
    .filter((value): value is number => typeof value === "number");

  const completedTurnCount = turns.filter((turn) => turn.status === "completed").length;
  const interruptedTurnCount = turns.filter((turn) => turn.status === "interrupted").length;
  const backchannelTriggeredCount = countEvents(events, "backchannel_triggered");
  const backchannelSuppressedCount = countEvents(events, "backchannel_suppressed");
  const pauseFillTriggeredCount = countEvents(events, "pause_fill_triggered");
  const pauseFillSuppressedCount = countEvents(events, "pause_fill_suppressed");
  const fallbackCount = countEvents(events, "duplex_fallback_entered");

  return {
    runId: bundle.meta.runId,
    sampleCount: latestMetricsByTurn.size,
    turnCount: turns.length,
    fallbackCount,
    errorCount: countEvents(events, "error"),
    backchannelTriggeredCount,
    backchannelSuppressedCount,
    pauseFillTriggeredCount,
    pauseFillSuppressedCount,
    interruptCompletedCount: interruptValues.length,
    completedTurnCount,
    interruptedTurnCount,
    ratios: {
      interruptedCompletedRatio: safeRatio(interruptedTurnCount, completedTurnCount),
      fallbackRate: safeRatio(fallbackCount, turns.length),
      backchannelTriggerRate: safeRatio(backchannelTriggeredCount, backchannelTriggeredCount + backchannelSuppressedCount),
      backchannelSuppressRate: safeRatio(backchannelSuppressedCount, backchannelTriggeredCount + backchannelSuppressedCount)
    },
    kpis: {
      bargeInDelayMs: summarizeDelay(interruptValues, HARD_KPIS.bargeInP95Ms),
      backchannelDelayMs: summarizeDelay(backchannelValues, HARD_KPIS.backchannelP95Ms),
      fallbackDelayMs: summarizeDelay(fallbackValues, HARD_KPIS.fallbackP95Ms)
    }
  };
}

function summarizeDelay(values: number[], thresholdMs: number): DelaySummary {
  return {
    count: values.length,
    p50: percentile(values, 50),
    p95: percentile(values, 95),
    p99: percentile(values, 99),
    pass: values.length === 0 ? undefined : (percentile(values, 95) ?? Number.POSITIVE_INFINITY) < thresholdMs,
    thresholdMs
  };
}

function percentile(values: number[], pct: number): number | undefined {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((pct / 100) * sorted.length) - 1));
  return sorted[index];
}

function countEvents(events: EventLogRecord[], eventName: string): number {
  return events.filter((entry) => entry.envelope.event_name === eventName).length;
}

function safeRatio(numerator: number, denominator: number): number | undefined {
  if (denominator <= 0) return undefined;
  return Number((numerator / denominator).toFixed(4));
}

async function main(): Promise<void> {
  const runId = process.argv[2] ?? (await findLatestRunId());
  const sessionId = process.argv[3];
  if (!runId) throw new Error("missing_run_id");
  const bundle = await loadRunArtifactBundle(runId);
  const summary = buildKpiSummary(bundle, sessionId);
  console.log(JSON.stringify(summary, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
