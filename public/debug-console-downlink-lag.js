/**
 * JOI Debug Console — Downlink Lag Instrumentation (dev-only).
 *
 * WP: WP-VOICE-OWNER-CONTINUOUS-DOWNLINK-LAG-INSTRUMENTATION-AND-DEBUG-CONSUMER-
 * THROTTLE-IMPLEMENT. Measures WHERE the Continuous-mode "minutes-late reply"
 * delay lives by timestamping every received WS envelope on the CLIENT side:
 *
 *   server emit (envelope.timestamp) -> client receive (Date.now at onmessage)
 *   -> client process (handler duration) -> UI render (throttled render cost).
 *
 * Governance invariants:
 * - Dev-only, default OFF. Enabled ONLY via ?downlinkLagV0=1|true or
 *   window.JOI_DOWNLINK_LAG_V0 === "true". When off, record() no-ops.
 * - Records ONLY metadata: seq / type / event_name / timestamps / durations /
 *   sessionId / turnId. NEVER message payload bodies, NEVER audio/transcripts.
 * - Touches no runtime protocol: it observes messages already delivered to the
 *   existing debug.html handler. No WS schema change, no server change.
 * - Clock-skew caveat: serverEventToClientReceive RAW values mix two wall
 *   clocks (server vs browser machine). The derived report therefore baselines
 *   on the MINIMUM observed raw value (best estimate of skew + min transit)
 *   and reports lagDeltaMs = raw - baseline, which is skew-free and is what
 *   "monotonic growth" / "batch flush" conclusions are drawn from.
 */
(function () {
  "use strict";

  var globalScope = typeof window !== "undefined" ? window : globalThis;

  var VERSION = "debug-console-downlink-lag-v1";
  var QUERY_KEYS = ["downlinkLagV0", "downlinklagv0"];
  var WINDOW_GATE = "JOI_DOWNLINK_LAG_V0";
  // Bound memory: ~20k envelopes (~7 min at 50 msg/s).
  var ENTRY_MAX = 20000;
  var RENDER_SAMPLE_MAX = 4000;
  // Two messages received within this window belong to the same arrival burst.
  var BATCH_GAP_MS = 50;
  // A burst is only meaningful when at least this many messages flush together.
  var BATCH_MIN_SIZE = 5;

  function isEnabled(win) {
    var scope = win || globalScope;
    try {
      var search = scope && scope.location && typeof scope.location.search === "string"
        ? scope.location.search
        : "";
      if (search && typeof scope.URLSearchParams === "function") {
        var params = new scope.URLSearchParams(search);
        for (var i = 0; i < QUERY_KEYS.length; i++) {
          var v = params.get(QUERY_KEYS[i]);
          if (v === "1" || v === "true") return true;
        }
      }
    } catch (_err) { /* fall through to window gate */ }
    try {
      return !!scope && scope[WINDOW_GATE] === "true";
    } catch (_err2) {
      return false;
    }
  }

  var entries = [];
  var renderSamples = [];
  var renderMode = "full"; // "full" | "low"
  var droppedEntries = 0;

  /**
   * Record one received WS envelope (metadata only). No-ops when the gate is
   * off so the per-message overhead in the hot onmessage path is one boolean.
   */
  function record(entry) {
    if (!isEnabled(globalScope)) return null;
    entry = entry || {};
    var rec = {
      seq: typeof entry.seq === "number" ? entry.seq : null,
      type: typeof entry.type === "string" ? entry.type : "unknown",
      eventName: typeof entry.eventName === "string" ? entry.eventName : null,
      serverTimestampMs: typeof entry.serverTimestampMs === "number" ? entry.serverTimestampMs : null,
      receivedAtMs: typeof entry.receivedAtMs === "number" ? entry.receivedAtMs : Date.now(),
      processMs: typeof entry.processMs === "number" ? entry.processMs : null,
      sessionId: typeof entry.sessionId === "string" ? entry.sessionId : null,
      turnId: typeof entry.turnId === "string" ? entry.turnId : null,
      generation: typeof entry.generation === "number" ? entry.generation : null,
      // Wire size of the message (string length ≈ bytes for JSON envelopes,
      // or Blob.size / ArrayBuffer.byteLength). SIZE ONLY — never content.
      bytes: typeof entry.bytes === "number" && isFinite(entry.bytes) ? entry.bytes : null,
      renderMode: renderMode,
    };
    entries.push(rec);
    if (entries.length > ENTRY_MAX) { entries.shift(); droppedEntries++; }
    return rec;
  }

  /** Record one UI render pass (name + cost + how many updates it coalesced). */
  function recordRender(name, costMs, coalescedCount) {
    if (!isEnabled(globalScope)) return null;
    var rec = {
      name: typeof name === "string" ? name : "render",
      costMs: typeof costMs === "number" ? costMs : null,
      coalescedCount: typeof coalescedCount === "number" ? coalescedCount : 1,
      at: Date.now(),
      renderMode: renderMode,
    };
    renderSamples.push(rec);
    if (renderSamples.length > RENDER_SAMPLE_MAX) renderSamples.shift();
    return rec;
  }

  function setRenderMode(mode) {
    if (mode === "full" || mode === "low") renderMode = mode;
    return renderMode;
  }

  function percentile(sorted, p) {
    if (!sorted.length) return null;
    var idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
    return sorted[idx];
  }

  function stats(values) {
    var nums = [];
    for (var i = 0; i < values.length; i++) {
      var v = values[i];
      if (typeof v === "number" && isFinite(v)) nums.push(v);
    }
    if (!nums.length) return { count: 0, p50: null, p95: null, max: null, mean: null };
    nums.sort(function (a, b) { return a - b; });
    var sum = 0;
    for (var j = 0; j < nums.length; j++) sum += nums[j];
    return {
      count: nums.length,
      p50: percentile(nums, 50),
      p95: percentile(nums, 95),
      max: nums[nums.length - 1],
      mean: sum / nums.length,
    };
  }

  /**
   * PURE derivation of the downlink-lag report from recorded entries. Exposed
   * separately so tests can drive it with synthetic entries.
   */
  function deriveDownlinkLagReport(entryList, renderList) {
    entryList = entryList || [];
    renderList = renderList || [];

    // --- server -> client receive lag (skew-corrected via min baseline) ---
    var raws = [];
    for (var i = 0; i < entryList.length; i++) {
      var e = entryList[i];
      if (typeof e.serverTimestampMs === "number" && typeof e.receivedAtMs === "number") {
        raws.push({
          raw: e.receivedAtMs - e.serverTimestampMs,
          recvTs: e.receivedAtMs,
          serverTs: e.serverTimestampMs,
          bytes: typeof e.bytes === "number" ? e.bytes : 0,
        });
      }
    }
    var baseline = null;
    for (var b = 0; b < raws.length; b++) {
      if (baseline === null || raws[b].raw < baseline) baseline = raws[b].raw;
    }
    var deltas = [];
    for (var d = 0; d < raws.length; d++) deltas.push(raws[d].raw - baseline);

    // --- monotonic growth: mean lag delta of the first vs last third ---
    var growth = { firstThirdMeanMs: null, lastThirdMeanMs: null, growing: false };
    if (deltas.length >= 6) {
      var third = Math.floor(deltas.length / 3);
      var firstStats = stats(deltas.slice(0, third));
      var lastStats = stats(deltas.slice(deltas.length - third));
      growth.firstThirdMeanMs = firstStats.mean;
      growth.lastThirdMeanMs = lastStats.mean;
      growth.growing = lastStats.mean !== null && firstStats.mean !== null
        && (lastStats.mean - firstStats.mean) > 1000
        && lastStats.mean > firstStats.mean * 2;
    }

    // --- batch flush detection: receive-time clusters whose members were
    // emitted over a much longer server span (queue drained in a burst) ---
    var clusters = [];
    var current = null;
    for (var c = 0; c < raws.length; c++) {
      var r = raws[c];
      if (current && (r.recvTs - current.lastRecv) <= BATCH_GAP_MS) {
        current.size++;
        current.lastRecv = r.recvTs;
        current.bytes += r.bytes;
        if (r.serverTs < current.minServer) current.minServer = r.serverTs;
        if (r.serverTs > current.maxServer) current.maxServer = r.serverTs;
      } else {
        if (current && current.size >= BATCH_MIN_SIZE) clusters.push(current);
        current = { size: 1, firstRecv: r.recvTs, lastRecv: r.recvTs, minServer: r.serverTs, maxServer: r.serverTs, bytes: r.bytes };
      }
    }
    if (current && current.size >= BATCH_MIN_SIZE) clusters.push(current);
    var clusteredMessages = 0;
    var maxClusterSize = 0;
    var maxClusterServerSpanMs = 0;
    var maxClusterBytes = 0;
    for (var k = 0; k < clusters.length; k++) {
      clusteredMessages += clusters[k].size;
      if (clusters[k].size > maxClusterSize) maxClusterSize = clusters[k].size;
      var span = clusters[k].maxServer - clusters[k].minServer;
      if (span > maxClusterServerSpanMs) maxClusterServerSpanMs = span;
      if (clusters[k].bytes > maxClusterBytes) maxClusterBytes = clusters[k].bytes;
    }

    // --- per-type counts + byte accounting (sizes only, never content) ---
    var typeCounts = {};
    var bytesByType = {};
    var processValues = [];
    var byteValues = [];
    var totalBytes = 0;
    var firstRecvTs = null;
    var lastRecvTs = null;
    for (var t = 0; t < entryList.length; t++) {
      var en = entryList[t];
      var key = en.type === "event" && en.eventName ? "event:" + en.eventName : en.type;
      typeCounts[key] = (typeCounts[key] || 0) + 1;
      if (typeof en.processMs === "number") processValues.push(en.processMs);
      if (typeof en.bytes === "number" && isFinite(en.bytes)) {
        byteValues.push(en.bytes);
        totalBytes += en.bytes;
        bytesByType[key] = (bytesByType[key] || 0) + en.bytes;
      }
      if (typeof en.receivedAtMs === "number") {
        if (firstRecvTs === null || en.receivedAtMs < firstRecvTs) firstRecvTs = en.receivedAtMs;
        if (lastRecvTs === null || en.receivedAtMs > lastRecvTs) lastRecvTs = en.receivedAtMs;
      }
    }
    var recvSpanMs = (firstRecvTs !== null && lastRecvTs !== null) ? lastRecvTs - firstRecvTs : null;
    var estimatedBytesPerSec = (recvSpanMs !== null && recvSpanMs > 0)
      ? totalBytes / (recvSpanMs / 1000)
      : null;
    var snapshotBytes = bytesByType["debug_snapshot"] || 0;
    var snapshotBytesRatio = totalBytes > 0 ? snapshotBytes / totalBytes : null;

    // --- render cost (split by render mode so full vs low are comparable) ---
    var renderCostFull = [];
    var renderCostLow = [];
    var maxCoalesced = 0;
    for (var rr = 0; rr < renderList.length; rr++) {
      var rs = renderList[rr];
      if (typeof rs.costMs === "number") {
        if (rs.renderMode === "low") renderCostLow.push(rs.costMs); else renderCostFull.push(rs.costMs);
      }
      if (typeof rs.coalescedCount === "number" && rs.coalescedCount > maxCoalesced) maxCoalesced = rs.coalescedCount;
    }

    return {
      messageCount: entryList.length,
      clockSkewCaveat: "serverEventToClientReceiveMs mixes server and client wall clocks; lagDelta values are baselined on the minimum observed raw lag (skew-free trend).",
      baselineRawLagMs: baseline,
      serverEventToClientReceiveMs: stats(deltas),
      clientProcessMs: stats(processValues),
      renderCostMsFull: stats(renderCostFull),
      renderCostMsLow: stats(renderCostLow),
      maxCoalescedRenders: maxCoalesced,
      growth: growth,
      batches: {
        clusterCount: clusters.length,
        clusteredMessages: clusteredMessages,
        clusteredRatio: entryList.length > 0 ? clusteredMessages / entryList.length : null,
        maxClusterSize: maxClusterSize,
        maxClusterServerSpanMs: maxClusterServerSpanMs,
        maxClusterBytes: maxClusterBytes,
        batchGapMs: BATCH_GAP_MS,
        batchMinSize: BATCH_MIN_SIZE,
      },
      typeCounts: typeCounts,
      // Byte accounting (sizes only; string length ≈ bytes for JSON envelopes).
      totalBytes: totalBytes,
      bytesByType: bytesByType,
      messageBytes: stats(byteValues),
      snapshotBytesRatio: snapshotBytesRatio,
      estimatedBytesPerSec: estimatedBytesPerSec,
    };
  }

  /** Export the full report as JSON (metadata only — no payload, no audio). */
  function exportReport() {
    return JSON.stringify({
      version: VERSION,
      enabled: isEnabled(globalScope),
      renderMode: renderMode,
      droppedEntries: droppedEntries,
      report: deriveDownlinkLagReport(entries, renderSamples),
      // Raw tails for offline inspection (bounded; metadata only).
      lastEntries: entries.slice(-2000),
      lastRenderSamples: renderSamples.slice(-500),
    }, null, 2);
  }

  function reset() {
    entries.length = 0;
    renderSamples.length = 0;
    droppedEntries = 0;
  }

  var api = {
    version: VERSION,
    windowGate: WINDOW_GATE,
    isEnabled: isEnabled,
    record: record,
    recordRender: recordRender,
    setRenderMode: setRenderMode,
    getRenderMode: function () { return renderMode; },
    deriveDownlinkLagReport: deriveDownlinkLagReport,
    exportReport: exportReport,
    reset: reset,
    getEntryCount: function () { return entries.length; },
  };

  if (globalScope) {
    globalScope.__joiDownlinkLag__ = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
