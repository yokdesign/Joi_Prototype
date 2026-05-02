/**
 * Weekly Report Generator — structured report from artifact data.
 *
 * 06_Weekly_Log: Auto-generate from artifacts:
 *   - turn count / interruption rate / avg latency / safety triggers / failure count
 *   - North Star alignment: presence / consistency / continuity
 *   - Evidence attachment: replayId / runId references
 *
 * Usage: npx tsx src/tools/weeklyReport.ts
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { loadRunArtifactBundle } from "../logging/runRecorder.js";
import { buildKpiSummary } from "./reportKpis.js";

interface WeeklyReportEntry {
  runId: string;
  timestamp: number;
  turnCount: number;
  completedTurns: number;
  bargeInCount: number;
  fallbackCount: number;
  safetyTriggerCount: number;
  avgFirstTokenMs: number;
  avgTtsFirstChunkMs: number;
  pauseFillCount: number;
}

interface WeeklyReport {
  generatedAt: string;
  periodStart: string;
  periodEnd: string;
  totalRuns: number;
  entries: WeeklyReportEntry[];
  aggregated: {
    totalTurns: number;
    totalCompleted: number;
    totalBargeIns: number;
    totalFallbacks: number;
    totalSafetyTriggers: number;
    avgFirstTokenMs: number;
    avgTtsFirstChunkMs: number;
    bargeInRate: string;
    fallbackRate: string;
  };
  northStarAlignment: {
    presence: string;
    consistency: string;
    continuity: string;
  };
}

async function generateWeeklyReport(): Promise<void> {
  const artifactsDir = path.resolve("artifacts/runs");
  if (!fs.existsSync(artifactsDir)) {
    console.log("No artifacts found. Run some scenarios first.");
    return;
  }

  const runDirs = fs.readdirSync(artifactsDir).filter((d) => {
    const metaPath = path.join(artifactsDir, d, "meta.json");
    return fs.existsSync(metaPath);
  });

  const now = Date.now();
  const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;

  const entries: WeeklyReportEntry[] = [];

  for (const runDir of runDirs) {
    try {
      const metaPath = path.join(artifactsDir, runDir, "meta.json");
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
      const runTimestamp = meta.startedAt ?? 0;

      if (runTimestamp < oneWeekAgo) continue;

      const bundle = await loadRunArtifactBundle(runDir);
      const sessionIds = [...new Set(bundle.events.map((e: any) => e.session_id).filter(Boolean))];
      const sessionId = sessionIds[0] as string ?? runDir;

      const kpis = buildKpiSummary(bundle, sessionId);

      entries.push({
        runId: runDir,
        timestamp: runTimestamp,
        turnCount: kpis.turnCount,
        completedTurns: kpis.completedTurnCount,
        bargeInCount: kpis.kpis.bargeInDelayMs.count ?? 0,
        fallbackCount: kpis.fallbackCount,
        safetyTriggerCount: kpis.errorCount,
        avgFirstTokenMs: kpis.kpis.bargeInDelayMs.p50 ?? 0,
        avgTtsFirstChunkMs: kpis.kpis.fallbackDelayMs.p50 ?? 0,
        pauseFillCount: kpis.pauseFillTriggeredCount,
      });
    } catch {
      // skip malformed runs
    }
  }

  const totalTurns = entries.reduce((s, e) => s + e.turnCount, 0);
  const totalCompleted = entries.reduce((s, e) => s + e.completedTurns, 0);
  const totalBargeIns = entries.reduce((s, e) => s + e.bargeInCount, 0);
  const totalFallbacks = entries.reduce((s, e) => s + e.fallbackCount, 0);
  const totalSafety = entries.reduce((s, e) => s + e.safetyTriggerCount, 0);
  const avgFirstToken = entries.length > 0 ? entries.reduce((s, e) => s + e.avgFirstTokenMs, 0) / entries.length : 0;
  const avgTtsChunk = entries.length > 0 ? entries.reduce((s, e) => s + e.avgTtsFirstChunkMs, 0) / entries.length : 0;

  const report: WeeklyReport = {
    generatedAt: new Date().toISOString(),
    periodStart: new Date(oneWeekAgo).toISOString().split("T")[0],
    periodEnd: new Date(now).toISOString().split("T")[0],
    totalRuns: entries.length,
    entries,
    aggregated: {
      totalTurns,
      totalCompleted,
      totalBargeIns,
      totalFallbacks,
      totalSafetyTriggers: totalSafety,
      avgFirstTokenMs: Math.round(avgFirstToken),
      avgTtsFirstChunkMs: Math.round(avgTtsChunk),
      bargeInRate: totalTurns > 0 ? `${((totalBargeIns / totalTurns) * 100).toFixed(1)}%` : "N/A",
      fallbackRate: totalTurns > 0 ? `${((totalFallbacks / totalTurns) * 100).toFixed(1)}%` : "N/A",
    },
    northStarAlignment: {
      presence: totalFallbacks === 0 ? "strong" : totalFallbacks <= 2 ? "adequate" : "needs_improvement",
      consistency: totalSafety <= entries.length ? "stable" : "fluctuating",
      continuity: totalCompleted >= totalTurns * 0.8 ? "strong" : "needs_improvement",
    },
  };

  const outPath = path.resolve(`artifacts/weekly-report-${report.periodEnd}.json`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));

  console.log(`Weekly report generated: ${outPath}`);
  console.log(`Period: ${report.periodStart} ~ ${report.periodEnd}`);
  console.log(`Runs: ${report.totalRuns}, Turns: ${report.aggregated.totalTurns}, Completed: ${report.aggregated.totalCompleted}`);
  console.log(`Barge-in rate: ${report.aggregated.bargeInRate}, Fallback rate: ${report.aggregated.fallbackRate}`);
  console.log(`North Star: presence=${report.northStarAlignment.presence}, consistency=${report.northStarAlignment.consistency}, continuity=${report.northStarAlignment.continuity}`);
}

generateWeeklyReport().catch((err) => { console.error(err); process.exit(1); });
