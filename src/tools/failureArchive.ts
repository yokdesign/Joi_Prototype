/**
 * Failure Archive — structured failure sample archival tool.
 *
 * Scans artifact runs for failed scenarios or abnormal KPIs,
 * extracts key evidence, and writes structured failure records
 * for post-mortem analysis.
 *
 * Usage: npx tsx src/tools/failureArchive.ts
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { loadRunArtifactBundle } from "../logging/runRecorder.js";
import { buildKpiSummary } from "./reportKpis.js";

interface FailureRecord {
  runId: string;
  timestamp: number;
  type: "scenario_failure" | "latency_anomaly" | "safety_anomaly" | "state_error";
  summary: string;
  evidence: {
    kpis?: Record<string, unknown>;
    events?: unknown[];
    snapshot?: unknown;
  };
}

const LATENCY_THRESHOLD_MS = 500;

async function archiveFailures(): Promise<void> {
  const artifactsDir = path.resolve("artifacts/runs");
  if (!fs.existsSync(artifactsDir)) {
    console.log("No artifacts found.");
    return;
  }

  const runDirs = fs.readdirSync(artifactsDir).filter((d) =>
    fs.existsSync(path.join(artifactsDir, d, "meta.json"))
  );

  const failures: FailureRecord[] = [];

  for (const runDir of runDirs) {
    try {
      const metaPath = path.join(artifactsDir, runDir, "meta.json");
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
      const bundle = await loadRunArtifactBundle(runDir);
      const sessionIds = [...new Set(bundle.events.map((e: any) => e.session_id).filter(Boolean))];
      const sessionId = (sessionIds[0] as string) ?? runDir;

      const kpis = buildKpiSummary(bundle, sessionId);

      const errorEvents = bundle.events.filter((e) => e.envelope.event_name === "error");
      if (errorEvents.length > 0) {
        failures.push({
          runId: runDir,
          timestamp: meta.startedAt ?? 0,
          type: "state_error",
          summary: `${errorEvents.length} error event(s) in run`,
          evidence: { events: errorEvents.slice(0, 5) as unknown[] },
        });
      }

      if ((kpis.kpis.bargeInDelayMs.p95 ?? 0) > LATENCY_THRESHOLD_MS) {
        failures.push({
          runId: runDir,
          timestamp: meta.startedAt ?? 0,
          type: "latency_anomaly",
          summary: `P95 barge-in delay ${kpis.kpis.bargeInDelayMs.p95}ms > ${LATENCY_THRESHOLD_MS}ms`,
          evidence: { kpis: kpis.kpis as unknown as Record<string, unknown> },
        });
      }

      if (kpis.fallbackCount > 0 && kpis.fallbackCount > kpis.turnCount * 0.5) {
        failures.push({
          runId: runDir,
          timestamp: meta.startedAt ?? 0,
          type: "scenario_failure",
          summary: `High fallback rate: ${kpis.fallbackCount}/${kpis.turnCount} turns triggered fallback`,
          evidence: { kpis: kpis.kpis as unknown as Record<string, unknown> },
        });
      }
    } catch {
      // skip malformed runs
    }
  }

  const outDir = path.resolve("artifacts");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, `failure-archive-${new Date().toISOString().split("T")[0]}.json`);
  fs.writeFileSync(outPath, JSON.stringify({ generatedAt: new Date().toISOString(), count: failures.length, failures }, null, 2));

  console.log(`Failure archive generated: ${outPath}`);
  console.log(`Total failure records: ${failures.length}`);
  for (const f of failures) {
    console.log(`  [${f.type}] ${f.runId}: ${f.summary}`);
  }
}

archiveFailures().catch((err) => { console.error(err); process.exit(1); });
