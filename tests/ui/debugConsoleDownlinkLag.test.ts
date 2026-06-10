import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const DL_MODULE_PATH = "public/debug-console-downlink-lag.js";
const VOICE_MODULE_PATH = "public/debug-console-owner-continuous-voice.js";

function loadDownlinkModule(search = "") {
  const sandbox: Record<string, any> = {
    window: { location: { search }, URLSearchParams },
    URLSearchParams,
    module: { exports: {} },
    Date,
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(DL_MODULE_PATH, "utf8"), sandbox, { filename: DL_MODULE_PATH });
  return sandbox.window.__joiDownlinkLag__;
}

function loadVoiceModule(search = "") {
  const sandbox: Record<string, any> = {
    window: {
      location: { search },
      URLSearchParams,
      btoa: (s: string) => Buffer.from(s, "binary").toString("base64"),
    },
    URLSearchParams,
    btoa: (s: string) => Buffer.from(s, "binary").toString("base64"),
    module: { exports: {} },
    console: { warn: () => {}, error: () => {} },
    Date,
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(VOICE_MODULE_PATH, "utf8"), sandbox, { filename: VOICE_MODULE_PATH });
  return sandbox.window;
}

// Synthetic envelope entry helper.
function entry(serverTs: number, recvTs: number, extra: Record<string, any> = {}) {
  return {
    seq: extra.seq ?? null,
    type: extra.type ?? "event",
    eventName: extra.eventName ?? null,
    serverTimestampMs: serverTs,
    receivedAtMs: recvTs,
    processMs: extra.processMs ?? 1,
    sessionId: extra.sessionId ?? "s",
    turnId: extra.turnId ?? null,
    generation: extra.generation ?? null,
    bytes: extra.bytes ?? null,
  };
}

describe("WP-VOICE-OWNER-CONTINUOUS-DOWNLINK-LAG-INSTRUMENTATION-AND-DEBUG-CONSUMER-THROTTLE-IMPLEMENT", () => {
  describe("gate (separate, default OFF)", () => {
    it("is OFF by default and ON only via ?downlinkLagV0=1|true or the window gate", () => {
      expect(loadDownlinkModule("").isEnabled({ location: { search: "" }, URLSearchParams })).toBe(false);
      expect(loadDownlinkModule("?downlinkLagV0=1").isEnabled({ location: { search: "?downlinkLagV0=1" }, URLSearchParams })).toBe(true);
      expect(loadDownlinkModule("?downlinkLagV0=true").isEnabled({ location: { search: "?downlinkLagV0=true" }, URLSearchParams })).toBe(true);
      expect(loadDownlinkModule("?downlinkLagV0=0").isEnabled({ location: { search: "?downlinkLagV0=0" }, URLSearchParams })).toBe(false);
      const winGated = { location: { search: "" }, URLSearchParams, JOI_DOWNLINK_LAG_V0: "true" } as any;
      expect(loadDownlinkModule("").isEnabled(winGated)).toBe(true);
    });

    it("record() no-ops when the gate is off", () => {
      const api = loadDownlinkModule("");
      api.record(entry(1000, 1100));
      expect(api.getEntryCount()).toBe(0);
    });

    it("record() stores metadata when the gate is on", () => {
      const api = loadDownlinkModule("?downlinkLagV0=1");
      const rec = api.record(entry(1000, 1100, { seq: 7, type: "turn_finished", turnId: "t1" }));
      expect(api.getEntryCount()).toBe(1);
      expect(rec.seq).toBe(7);
      expect(rec.type).toBe("turn_finished");
      expect(rec.turnId).toBe("t1");
    });
  });

  describe("deriveDownlinkLagReport (pure)", () => {
    const api = loadDownlinkModule("?downlinkLagV0=1");

    it("baselines server→receive lag on the minimum raw value (clock-skew free)", () => {
      // raw lags: 100, 150, 100, 2100 → baseline 100 → deltas 0, 50, 0, 2000
      const report = api.deriveDownlinkLagReport([
        entry(1000, 1100),
        entry(2000, 2150),
        entry(3000, 3100),
        entry(4000, 6100),
      ], []);
      expect(report.baselineRawLagMs).toBe(100);
      expect(report.serverEventToClientReceiveMs.max).toBe(2000);
      expect(report.serverEventToClientReceiveMs.count).toBe(4);
      expect(report.clockSkewCaveat).toContain("baselined");
    });

    it("flags monotonic growth when the last third lags far beyond the first third", () => {
      const growing: any[] = [];
      for (let i = 0; i < 30; i++) {
        // lag grows 0 → 14500ms across the run
        growing.push(entry(i * 1000, i * 1000 + 100 + i * 500));
      }
      const report = api.deriveDownlinkLagReport(growing, []);
      expect(report.growth.growing).toBe(true);
      expect(report.growth.lastThirdMeanMs).toBeGreaterThan(report.growth.firstThirdMeanMs);

      const flat: any[] = [];
      for (let i = 0; i < 30; i++) flat.push(entry(i * 1000, i * 1000 + 100));
      expect(api.deriveDownlinkLagReport(flat, []).growth.growing).toBe(false);
    });

    it("detects batch flushes: many messages received together that were emitted over a long server span", () => {
      const batch: any[] = [];
      // 10 messages emitted over 60s server-side, all received within 20ms
      for (let i = 0; i < 10; i++) {
        batch.push(entry(100000 + i * 6000, 200000 + i * 2));
      }
      const report = api.deriveDownlinkLagReport(batch, []);
      expect(report.batches.clusterCount).toBe(1);
      expect(report.batches.maxClusterSize).toBe(10);
      expect(report.batches.maxClusterServerSpanMs).toBe(54000);
      expect(report.batches.clusteredRatio).toBe(1);
    });

    it("aggregates per-type counts and client process stats", () => {
      const report = api.deriveDownlinkLagReport([
        entry(1000, 1100, { type: "event", eventName: "speech_started", processMs: 2 }),
        entry(2000, 2100, { type: "event", eventName: "speech_started", processMs: 4 }),
        entry(3000, 3100, { type: "turn_finished", processMs: 30 }),
      ], []);
      expect(report.typeCounts["event:speech_started"]).toBe(2);
      expect(report.typeCounts["turn_finished"]).toBe(1);
      expect(report.clientProcessMs.max).toBe(30);
    });

    it("accounts message bytes: totals, per-type, stats, snapshot ratio, cluster bytes, rate", () => {
      // 4 messages over 2s: two big snapshots (40k + 60k), two small events
      // (500 + 500); the first three arrive within one 50ms burst... use ≥5 for
      // a cluster — build a 5-message burst instead.
      const entries = [
        entry(1000, 100000, { type: "debug_snapshot", bytes: 40000 }),
        entry(1100, 100010, { type: "debug_snapshot", bytes: 60000 }),
        entry(1200, 100020, { type: "event", eventName: "speech_started", bytes: 500 }),
        entry(1300, 100030, { type: "event", eventName: "speech_started", bytes: 500 }),
        entry(1400, 100040, { type: "tts_chunk", bytes: 1000 }),
        entry(2000, 102000, { type: "turn_finished", bytes: 2000 }),
      ];
      const report = api.deriveDownlinkLagReport(entries, []);
      expect(report.totalBytes).toBe(104000);
      expect(report.bytesByType["debug_snapshot"]).toBe(100000);
      expect(report.bytesByType["event:speech_started"]).toBe(1000);
      expect(report.messageBytes.count).toBe(6);
      expect(report.messageBytes.max).toBe(60000);
      expect(report.snapshotBytesRatio).toBeCloseTo(100000 / 104000, 5);
      // burst of 5 messages within 50ms gaps → cluster bytes = 102000
      expect(report.batches.maxClusterBytes).toBe(102000);
      // 104000 bytes over the 2s receive span
      expect(report.estimatedBytesPerSec).toBeCloseTo(52000, 0);
    });

    it("tolerates entries without bytes (older recordings)", () => {
      const report = api.deriveDownlinkLagReport([
        entry(1000, 1100, { type: "event", eventName: "x" }),
        entry(2000, 2100, { type: "debug_snapshot", bytes: 1234 }),
      ], []);
      expect(report.totalBytes).toBe(1234);
      expect(report.messageBytes.count).toBe(1);
      expect(report.snapshotBytesRatio).toBe(1);
    });

    it("splits render cost by render mode and reports max coalesced renders", () => {
      const report = api.deriveDownlinkLagReport([], [
        { name: "updateState", costMs: 120, coalescedCount: 3, renderMode: "full" },
        { name: "updateState", costMs: 80, coalescedCount: 1, renderMode: "full" },
        { name: "updateState", costMs: 2, coalescedCount: 6, renderMode: "low" },
      ]);
      expect(report.renderCostMsFull.count).toBe(2);
      expect(report.renderCostMsFull.max).toBe(120);
      expect(report.renderCostMsLow.max).toBe(2);
      expect(report.maxCoalescedRenders).toBe(6);
    });
  });

  describe("export", () => {
    it("exports a JSON report with NO payload/audio fields", () => {
      const api = loadDownlinkModule("?downlinkLagV0=1");
      api.record(entry(1000, 1100, { type: "tts_chunk" }));
      api.recordRender("updateState", 5, 1);
      const json = api.exportReport();
      expect(json).not.toContain("pcm16Base64");
      expect(json).not.toContain("assistantText");
      const parsed = JSON.parse(json);
      expect(parsed.version).toBe("debug-console-downlink-lag-v1");
      expect(parsed.report.messageCount).toBe(1);
      expect(Array.isArray(parsed.lastEntries)).toBe(true);
    });

    it("setRenderMode tags subsequent records", () => {
      const api = loadDownlinkModule("?downlinkLagV0=1");
      expect(api.setRenderMode("low")).toBe("low");
      const rec = api.record(entry(1000, 1100));
      expect(rec.renderMode).toBe("low");
      expect(api.setRenderMode("bogus")).toBe("low"); // invalid values ignored
    });
  });

  describe("latency byCycle negative-duration fix (owner-continuous-voice mirror)", () => {
    it("reports null + unpaired instead of a negative cross-exchange duration", () => {
      const win = loadVoiceModule("?realtimeLatencyV0=1");
      const L = win.__joiRealtimeLatency__;
      L.reset();
      L.bumpCycle();
      // Marks deliberately out of pair order within ONE cycle bucket: the
      // tts/playback marks belong to the PREVIOUS exchange (earlier t) while
      // llm_text_received belongs to the current one (later t).
      L.mark("tts_audio_uri_received", win, 50);
      L.mark("playback_start", win, 60);
      L.mark("llm_text_received", win, 100);
      const byCycle = L.deriveByCycle();
      const cycle1 = byCycle.find((c: any) => c.cycle === 1);
      expect(cycle1).toBeTruthy();
      expect(cycle1.derived.llmToTtsReadyMs).toBeNull();
      expect(cycle1.derived.unpaired).toContain("llmToTtsReadyMs");
    });

    it("keeps positive same-exchange durations intact", () => {
      const win = loadVoiceModule("?realtimeLatencyV0=1");
      const L = win.__joiRealtimeLatency__;
      L.reset();
      L.bumpCycle();
      L.mark("llm_text_received", win, 100);
      L.mark("tts_audio_uri_received", win, 400);
      const byCycle = L.deriveByCycle();
      const cycle1 = byCycle.find((c: any) => c.cycle === 1);
      expect(cycle1.derived.llmToTtsReadyMs).toBe(300);
      expect(cycle1.derived.unpaired).toEqual([]);
    });
  });

  describe("debug.html wiring", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");

    it("loads the downlink-lag module via the existing static allowlist route", () => {
      expect(body).toContain('<script src="/debug-console-downlink-lag.js"></script>');
    });

    it("instruments the WS message handler (receive wall time + process duration + DL.record)", () => {
      expect(body).toContain("const dlRecvWall = Date.now();");
      expect(body).toContain("DL.record({");
      expect(body).toContain("serverTimestampMs: typeof msg.timestamp");
    });

    it("captures wire size only (string length / byteLength / Blob size), never content", () => {
      expect(body).toContain('bytes: typeof event.data === "string" ? event.data.length');
      expect(body).toContain("event.data.byteLength");
      expect(body).toContain("event.data.size");
    });

    it("coalesces debug_snapshot renders through scheduleUpdateState (no per-message full repaint)", () => {
      expect(body).toContain('if (msg.type === "debug_snapshot") scheduleUpdateState(msg);');
      expect(body).toContain("SNAPSHOT_RENDER_MIN_INTERVAL_MS");
      expect(body).toContain("window.setTimeout(flushSnapshotRender, delay);");
      // no remaining per-message direct updateState caller
      const directCalls = body.match(/updateState\(msg\)/g) || [];
      expect(directCalls.length).toBe(0);
      // DEC-065 guard compatibility: the rAF literal stays banned in debug.html
      expect(body).not.toContain("requestAnimationFrame(");
    });

    it("offers a low-render / compact mode (query init + runtime toggle) that skips heavy panes", () => {
      expect(body).toContain('id="lowRenderToggle"');
      expect(body).toContain("lowRenderV0");
      expect(body).toContain("if (lowRenderMode) {");
      expect(body).toContain("setLowRenderMode");
    });

    it("throttles the per-message owner-voice status repaint", () => {
      expect(body).toContain("scheduleOwnerVoiceStatus();");
      expect(body).toContain("function scheduleOwnerVoiceStatus()");
    });

    it("adds the downlink-lag export button", () => {
      expect(body).toContain('id="ownerVoiceExportDownlinkBtn"');
      expect(body).toContain("downlink-lag-report-");
    });
  });
});
