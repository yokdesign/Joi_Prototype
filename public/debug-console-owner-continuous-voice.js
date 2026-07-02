/**
 * Debug Console — Owner Continuous Voice v0 (dev-only live-mic controller).
 *
 * Authorized by DEC-128 (Docs/180), planned by Docs/181. This dev-only module
 * adds the browser live-microphone capture path the Owner needs to continuously
 * experience JOI voice, on top of the already-working v0 playback/barge-in
 * (`public/debug-console-realtime-duplex-dev-loop.js`) and the existing
 * `audio_chunk` uplink contract:
 *
 *   1. capture the mic via getUserMedia with REQUIRED AEC constraints
 *      (echoCancellation/noiseSuppression/autoGainControl), only after the dev
 *      flag is on AND an explicit Owner click;
 *   2. downsample to 24000 Hz mono PCM16 (to match the SenseVoice ASR provider's
 *      configured sample rate), slice into 20ms / 480-sample frames, and hand
 *      each allowed frame to the caller's onFrame (which uplinks the existing
 *      `audio_chunk` — no WS schema change);
 *   3. gate sending: push-to-talk (send only while held) or gated continuous
 *      (energy threshold + no-self-trigger suppression while JOI plays);
 *   4. no-self-trigger: never feed playback audio back into the mic/audio_chunk;
 *      suppress local input while JOI playback is active unless live speech is
 *      detected; log every suppress/accept decision.
 *
 * Governance invariants (DEC-128):
 * - default OFF: enabled only when ?ownerContinuousVoiceV0=1|true is in the URL
 *   or window.JOI_OWNER_CONTINUOUS_EXPERIENCE_V0 === "true". With the flag off,
 *   this module captures nothing and the UI stays hidden.
 * - audio rides the existing WS `audio_chunk` uplink (already in the schema) for
 *   capture, and the existing HTTP /audio/tts-audio route for playback. This
 *   module adds no endpoint and no WebSocket schema field.
 * - no production/default playback; no runtime_ready/enabled/client_visible; no
 *   product readiness; no micro-response playback. Browser AEC is best-effort,
 *   NOT a product-grade AEC guarantee.
 */
(function initOwnerContinuousVoice(globalScope) {
  "use strict";

  var VERSION = "owner-continuous-voice-v0-client-v1";
  var ENABLE_QUERY_KEYS = ["ownerContinuousVoiceV0", "ownercontinuousvoicev0"];
  var WINDOW_GATE = "JOI_OWNER_CONTINUOUS_EXPERIENCE_V0";
  var TTS_STREAMING_VERTICAL_SLICE_QUERY_KEYS = ["ttsStreamingVerticalSliceV0", "ttsstreamingverticalslicev0"];
  var TTS_STREAMING_VERTICAL_SLICE_WINDOW_GATE = "JOI_TTS_STREAMING_VERTICAL_SLICE_V0";
  var PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_QUERY_KEYS = ["presenceMicroResponseAudibleLaneV0", "presencemicroresponseaudiblelanev0"];
  var PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_WINDOW_GATE = "JOI_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_V0";

  var TARGET_SAMPLE_RATE = 24000;
  var FRAME_SAMPLES = 480; // 20ms @ 24kHz
  var FRAME_MS = 20;
  // Default continuous-mode energy gate (mean abs amplitude, 0..32768). Tuned
  // conservatively so silence does not stream; push-to-talk is the default mode.
  var DEFAULT_ENERGY_THRESHOLD = 600;
  // Consecutive above-threshold frames (~60ms) required before a live barge-in
  // commits, to debounce transient playback bleed surviving browser AEC.
  var BARGE_IN_REQUIRED_FRAMES = 3;
  // Echo-aware barge-in guards (WP-VOICE-OWNER-CONTINUOUS-FALSE-BARGE-IN-AND-
  // LATENCY-MARKER-FIX, "D"). Mirror of src/voice/ownerContinuousVoiceFrameHelper.
  // grace: no commit for the first 1000ms of playback (bleed is strongest at
  // onset); frames-to-commit: 6 sustained frames (~120ms) so a single spike
  // cannot commit; multiplier: playback commit threshold = base * 2 (echo
  // ordinarily survives below this); cooldown: 800ms re-commit lockout.
  var PLAYBACK_BARGE_IN_GRACE_MS = 1000;
  var PLAYBACK_BARGE_IN_FRAMES_TO_COMMIT = 6;
  var PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER = 2;
  var BARGE_IN_COOLDOWN_MS = 800;

  // ---- Live-Mic PTT Capture-Integrity Baseline (Docs/194) ----
  // A SEPARATE dev gate, DEFAULT OFF, used to surface the baseline panel and to
  // run a baseline capture session that DISABLES playback/barge-in so mic
  // capture can be diagnosed in isolation. Mirrors src/voice/
  // liveMicCaptureIntegrityReport.ts constants.
  var LIVE_MIC_PTT_BASELINE_QUERY_KEYS = ["liveMicPttBaselineV0", "livemicpttbaselinev0"];
  var LIVE_MIC_PTT_BASELINE_WINDOW_GATE = "JOI_LIVE_MIC_PTT_BASELINE_V0";
  var CAPTURE_CLIPPING_PCM16_THRESHOLD = 32000;
  var CAPTURE_SILENCE_ENERGY_THRESHOLD = 80;
  var CAPTURE_DUPLICATE_MIN_ENERGY = 120;
  var CAPTURE_EXTREME_CHUNK_COUNT = 4000;
  // Cap stored per-chunk metadata to bound memory (~120s @ 50 chunks/s). Running
  // accumulators stay exact even after the meta ring buffer wraps.
  var CAPTURE_META_MAX = 6000;
  // After a PTT release (silence tail sent), wait at most this long for the
  // server's `turn_finished.transcript.text_final` before marking the phrase
  // attempt's ASR result as a timeout. The release silence tail is ~2.4s, so
  // this leaves ample headroom for deferred-final ASR + network.
  var ASR_ATTEMPT_TIMEOUT_MS = 12000;
  // Soft target count of PTT phrase attempts in one baseline run (Doc 194 §8
  // lists five test phrases). Used only for the "Attempt N/5" UI hint.
  var PTT_BASELINE_TARGET_ATTEMPTS = 5;

  function isLiveMicPttBaselineEnabled(win) {
    var scope = win || globalScope;
    if (readKeysEnabled(scope, LIVE_MIC_PTT_BASELINE_QUERY_KEYS)) return true;
    try {
      return !!scope && scope[LIVE_MIC_PTT_BASELINE_WINDOW_GATE] === "true";
    } catch (_err) {
      return false;
    }
  }

  function readQueryEnabled(win) {
    try {
      var search = win && win.location && typeof win.location.search === "string"
        ? win.location.search
        : "";
      if (!search) return false;
      var params = new (win.URLSearchParams || URLSearchParams)(search);
      for (var i = 0; i < ENABLE_QUERY_KEYS.length; i++) {
        var v = params.get(ENABLE_QUERY_KEYS[i]);
        if (v === "1" || v === "true") return true;
      }
    } catch (_err) {
      /* defensive: no query access */
    }
    return false;
  }

  function readWindowGateEnabled(win) {
    try {
      return !!win && win[WINDOW_GATE] === "true";
    } catch (_err) {
      return false;
    }
  }

  /** Dev flag decision: default OFF; on only via query param or window gate. */
  function isEnabled(win) {
    var scope = win || globalScope;
    return readQueryEnabled(scope) || readWindowGateEnabled(scope);
  }

  /** REQUIRED dev-only getUserMedia AEC constraints (DEC-128). */
  function getConstraints() {
    return {
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    };
  }

  // ---- dev-only latency instrumentation (mirror of
  //      src/voice/realtimeLatencyReport.ts) ----
  // Separate dev gate, DEFAULT OFF. The recorder no-ops unless
  // ?realtimeLatencyV0=1|true is in the URL or
  // window.JOI_REALTIME_LATENCY_V0 === "true". A MARK stores ONLY a marker name
  // plus numeric timestamps — never audio, transcript text, or model output.
  var LATENCY_ENABLE_QUERY_KEYS = ["realtimeLatencyV0", "realtimelatencyv0"];
  var LATENCY_WINDOW_GATE = "JOI_REALTIME_LATENCY_V0";
  var LATENCY_MARKERS = [
    "owner_mic_start",
    "owner_speech_candidate_start",
    "owner_speech_candidate_end",
    "audio_chunk_first_sent",
    "audio_chunk_last_sent",
    "asr_final_received",
    "llm_text_received",
    // `*_uri_*` (not `*_url_*`): the debug-console anti-smuggling guard forbids
    // the literal `audio_url`/`audioUrl`. Semantics unchanged.
    "tts_audio_uri_received",
    "audio_download_start",
    "audio_download_ready",
    "playback_start",
    "playback_end",
    "playback_stop_reason",
    "barge_in_candidate",
    "barge_in_commit",
  ];

  function readKeysEnabled(win, keys) {
    try {
      var search = win && win.location && typeof win.location.search === "string"
        ? win.location.search
        : "";
      if (!search) return false;
      var params = new (win.URLSearchParams || URLSearchParams)(search);
      for (var i = 0; i < keys.length; i++) {
        var v = params.get(keys[i]);
        if (v === "1" || v === "true") return true;
      }
    } catch (_err) {
      /* defensive */
    }
    return false;
  }

  function readTtsStreamingVerticalSliceState(win) {
    var scope = win || globalScope;
    if (readKeysEnabled(scope, TTS_STREAMING_VERTICAL_SLICE_QUERY_KEYS)) {
      return {
        requested: true,
        enabled: true,
        source: "query",
        disabledReason: null,
        segmentPlaybackQueueEnabled: true,
        segmentPlaybackDisabledReason: null,
      };
    }
    try {
      var gate = scope && scope[TTS_STREAMING_VERTICAL_SLICE_WINDOW_GATE];
      if (gate === "true" || gate === "1") {
        return {
          requested: true,
          enabled: true,
          source: "window",
          disabledReason: null,
          segmentPlaybackQueueEnabled: true,
          segmentPlaybackDisabledReason: null,
        };
      }
    } catch (_err) {
      /* defensive */
    }
    return {
      requested: false,
      enabled: false,
      source: null,
      disabledReason: "streaming_flag_absent",
      segmentPlaybackQueueEnabled: false,
      segmentPlaybackDisabledReason: "streaming_flag_absent",
    };
  }

  function isTtsStreamingVerticalSliceEnabled(win) {
    return readTtsStreamingVerticalSliceState(win).enabled === true;
  }

  function isPresenceMicroResponseAudibleLaneEnabled(win) {
    var scope = win || globalScope;
    if (readKeysEnabled(scope, PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_QUERY_KEYS)) return true;
    try {
      var gate = scope && scope[PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_WINDOW_GATE];
      return gate === "true" || gate === "1";
    } catch (_err) {
      return false;
    }
  }

  function isLatencyEnabled(win) {
    var scope = win || globalScope;
    if (readKeysEnabled(scope, LATENCY_ENABLE_QUERY_KEYS)) return true;
    try {
      return !!scope && scope[LATENCY_WINDOW_GATE] === "true";
    } catch (_err) {
      return false;
    }
  }

  function latencyNowMs() {
    var perf = globalScope && globalScope.performance;
    return perf && typeof perf.now === "function" ? perf.now() : Date.now();
  }

  var latencyMarks = [];
  // Per-exchange cycle id (one user-utterance → JOI-reply round). Tagged onto
  // every mark so a derived report never mixes one turn's audio_chunk_last_sent
  // with another turn's asr_final_received (the cross-turn reuse bug). A new
  // cycle begins at the first sent frame of a fresh utterance (bumpCycle()).
  var latencyCycleId = 0;

  function latencyBumpCycle() {
    latencyCycleId += 1;
    return latencyCycleId;
  }

  /**
   * Record a dev-only latency marker. No-ops unless the latency dev gate is on.
   * Stores ONLY name + timestamps + the current cycle/generation tags (never any
   * audio/text payload). `tOverride` lets the caller backdate to a previously
   * captured monotonic timestamp.
   */
  function latencyMark(name, win, tOverride) {
    if (!isLatencyEnabled(win || globalScope)) return null;
    if (typeof name !== "string" || name.length === 0 || name.length > 64) {
      return null;
    }
    var t = typeof tOverride === "number" && isFinite(tOverride)
      ? tOverride
      : latencyNowMs();
    var gen = (typeof state !== "undefined" && state && typeof state.activeGeneration === "number")
      ? state.activeGeneration
      : null;
    var entry = { name: name, t: t, wall: Date.now(), cycle: latencyCycleId, generation: gen };
    latencyMarks.push(entry);
    if (latencyMarks.length > 2000) latencyMarks.shift();
    return entry;
  }

  function latencyLastMark(name) {
    for (var i = latencyMarks.length - 1; i >= 0; i--) {
      if (latencyMarks[i] && latencyMarks[i].name === name) return latencyMarks[i];
    }
    return null;
  }

  function latencyDiff(aName, bName) {
    var a = latencyLastMark(aName);
    var b = latencyLastMark(bName);
    if (!a || !b) return null;
    var d = b.t - a.t;
    return isFinite(d) ? d : null;
  }

  function latencySpeechEnd() {
    return latencyLastMark("audio_chunk_last_sent")
      || latencyLastMark("owner_speech_candidate_end");
  }

  /** Mirror of deriveRealtimeLatencyReport: durations only, null when missing. */
  function latencyDerive() {
    var speechEnd = latencySpeechEnd();
    var asrFinal = latencyLastMark("asr_final_received");
    var playbackStart = latencyLastMark("playback_start");
    var speechEndToAsr = (speechEnd && asrFinal && isFinite(asrFinal.t - speechEnd.t))
      ? asrFinal.t - speechEnd.t : null;
    var total = (speechEnd && playbackStart && isFinite(playbackStart.t - speechEnd.t))
      ? playbackStart.t - speechEnd.t : null;
    return {
      speechEndToAsrFinalMs: speechEndToAsr,
      asrFinalToLlmMs: latencyDiff("asr_final_received", "llm_text_received"),
      llmToTtsReadyMs: latencyDiff("llm_text_received", "tts_audio_uri_received"),
      ttsReadyToPlaybackStartMs: latencyDiff("tts_audio_uri_received", "playback_start"),
      audioDownloadMs: latencyDiff("audio_download_start", "audio_download_ready"),
      totalSpeechEndToPlaybackStartMs: total,
      playbackDurationMs: latencyDiff("playback_start", "playback_end"),
    };
  }

  /**
   * Mirror of deriveRealtimeLatencyReportByCycle: a SEPARATE derived report per
   * exchange cycle, computed strictly from that cycle's own marks. A turn that
   * never recorded audio_chunk_last_sent yields speechEndToAsrFinalMs: null
   * instead of reusing the previous turn's last-sent timestamp.
   */
  function latencyDeriveByCycle() {
    var order = [];
    var groups = {};
    for (var i = 0; i < latencyMarks.length; i++) {
      var m = latencyMarks[i];
      if (!m) continue;
      var key = typeof m.cycle === "number" ? m.cycle : "null";
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(m);
    }
    var out = [];
    for (var j = 0; j < order.length; j++) {
      var bucket = groups[order[j]];
      var gen = null;
      for (var k = 0; k < bucket.length; k++) {
        if (typeof bucket[k].generation === "number") gen = bucket[k].generation;
      }
      out.push({
        cycle: order[j] === "null" ? null : Number(order[j]),
        generation: gen,
        derived: latencyDeriveForMarks(bucket),
      });
    }
    return out;
  }

  // Derive durations from an explicit subset of marks (used per-cycle). Mirrors
  // latencyDerive but scoped to the provided marks (no cross-cycle fallback).
  // Negative-duration guard (downlink-lag WP): a cycle bucket can legitimately
  // contain marks of TWO exchanges (the cycle id bumps on the NEXT utterance's
  // first frame, so a turn's tts/playback marks land in the following cycle).
  // Pairing the latest marks across that seam used to yield NEGATIVE durations
  // (e.g. llmToTtsReadyMs: -84825ms). A negative duration means the two marks
  // do NOT belong to the same exchange — report null and list the pair under
  // `unpaired` instead of emitting a misleading negative latency.
  function latencyDeriveForMarks(marks) {
    var unpaired = [];
    function last(name) {
      for (var i = marks.length - 1; i >= 0; i--) {
        if (marks[i] && marks[i].name === name) return marks[i];
      }
      return null;
    }
    function guard(key, v) {
      if (v === null) return null;
      if (v < 0) { unpaired.push(key); return null; }
      return v;
    }
    function d(key, aName, bName) {
      var a = last(aName); var b = last(bName);
      if (!a || !b) return null;
      var v = b.t - a.t;
      return guard(key, isFinite(v) ? v : null);
    }
    var speechEnd = last("audio_chunk_last_sent") || last("owner_speech_candidate_end");
    var asrFinal = last("asr_final_received");
    var playbackStart = last("playback_start");
    var speechEndToAsr = (speechEnd && asrFinal && isFinite(asrFinal.t - speechEnd.t)) ? asrFinal.t - speechEnd.t : null;
    var total = (speechEnd && playbackStart && isFinite(playbackStart.t - speechEnd.t)) ? playbackStart.t - speechEnd.t : null;
    return {
      speechEndToAsrFinalMs: guard("speechEndToAsrFinalMs", speechEndToAsr),
      asrFinalToLlmMs: d("asrFinalToLlmMs", "asr_final_received", "llm_text_received"),
      llmToTtsReadyMs: d("llmToTtsReadyMs", "llm_text_received", "tts_audio_uri_received"),
      ttsReadyToPlaybackStartMs: d("ttsReadyToPlaybackStartMs", "tts_audio_uri_received", "playback_start"),
      audioDownloadMs: d("audioDownloadMs", "audio_download_start", "audio_download_ready"),
      totalSpeechEndToPlaybackStartMs: guard("totalSpeechEndToPlaybackStartMs", total),
      playbackDurationMs: d("playbackDurationMs", "playback_start", "playback_end"),
      unpaired: unpaired,
    };
  }

  function latencyReset() {
    latencyMarks.length = 0;
    latencyCycleId = 0;
  }

  /**
   * Export the dev-only latency report as JSON. Includes raw marks (name +
   * timestamps + cycle/generation tags), the global derived durations, and a
   * per-cycle breakdown. Contains NO audio payload by construction.
   */
  function firstMark(marks, name) {
    for (var i = 0; i < marks.length; i += 1) {
      if (marks[i] && marks[i].name === name) return marks[i];
    }
    return null;
  }

  function lastMarkIn(marks, name) {
    for (var i = marks.length - 1; i >= 0; i -= 1) {
      if (marks[i] && marks[i].name === name) return marks[i];
    }
    return null;
  }

  function firstNullableNumber(a, b) {
    var av = nullableNumber(a);
    if (av !== null) return av;
    return nullableNumber(b);
  }

  function markAt(mark) {
    return mark ? firstNullableNumber(mark.wall, mark.t) : null;
  }

  function markTime(mark) {
    return mark ? firstNullableNumber(mark.t, mark.wall) : null;
  }

  function positiveDurationMs(start, end) {
    var d = durationMs(start, end);
    return d !== null && d >= 0 ? d : null;
  }

  function pushWarning(list, warning) {
    if (!warning) return;
    for (var i = 0; i < list.length; i += 1) {
      if (list[i] === warning) return;
    }
    list.push(warning);
  }

  function dominantPostAsrLatency(values) {
    var best = { bucket: "unknown", value: null };
    function consider(bucket, value) {
      value = nullableNumber(value);
      if (value === null || value < 0) return;
      if (best.value === null || value > best.value) best = { bucket: bucket, value: value };
    }
    consider("llm_wait", values.asrFinalToLlmRequestStartMs);
    consider("llm_generation", values.llmRequestDurationMs);
    consider("tts_wait", values.llmCompleteToTtsRequestStartMs);
    consider("tts_first_chunk", values.ttsRequestToFirstChunkMs);
    consider("tts_synthesis", values.ttsRequestDurationMs);
    consider("tts_merge", values.ttsMergeDurationMs);
    consider("artifact_ready", values.ttsCompleteToArtifactReadyMs);
    consider("playback_start", values.audioArtifactReadyToPlaybackStartMs);
    return best;
  }

  function dominantPostAsrBucket(values) {
    return dominantPostAsrLatency(values).bucket;
  }

  function responseTimingCompleteness(llmStatus, ttsStatus, hasServerResponseTiming) {
    if (!hasServerResponseTiming) return "client_only";
    if (llmStatus === "observed" && ttsStatus === "observed") return "complete";
    if (llmStatus !== "observed" && ttsStatus === "observed") return "partial_llm";
    if (llmStatus === "observed" && ttsStatus !== "observed") return "partial_tts";
    return "incomplete";
  }

  function cloneTimingSummary(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    var out = {};
    for (var key in value) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
      var n = nullableNumber(value[key]);
      if (n !== null) out[key] = n;
    }
    return Object.keys(out).length ? out : null;
  }

  function cloneNumberArray(value, maxItems) {
    if (!Array.isArray(value)) return [];
    var out = [];
    var limit = typeof maxItems === "number" && maxItems > 0 ? maxItems : 16;
    for (var i = 0; i < value.length && out.length < limit; i++) {
      var n = nullableNumber(value[i]);
      if (n !== null) out.push(n);
    }
    return out;
  }

  function cloneMemoryPromptSourceCounts(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return {
      recentTurns: Math.max(0, nullableNumber(value.recentTurns) || 0),
      episodicRecalls: Math.max(0, nullableNumber(value.episodicRecalls) || 0),
      profileFacts: Math.max(0, nullableNumber(value.profileFacts) || 0),
      handoffSummary: Math.max(0, nullableNumber(value.handoffSummary) || 0),
    };
  }

  function dominantTtsLatency(values) {
    var best = { bucket: "unknown", value: null };
    function consider(bucket, value) {
      value = nullableNumber(value);
      if (value === null || value < 0) return;
      if (best.value === null || value > best.value) best = { bucket: bucket, value: value };
    }
    consider("tts_queue", values.ttsRequestToFirstChunkStartMs);
    consider("first_chunk_synthesis", values.ttsFirstChunkDurationMs);
    consider("later_chunk_synthesis", values.ttsLaterChunkDurationMs);
    consider("wav_merge", values.ttsMergeDurationMs);
    consider("artifact_write", values.ttsArtifactWriteDurationMs);
    consider("artifact_after_completion_architecture", values.ttsFirstChunkCompleteToArtifactReadyMs);
    return best;
  }

  function groupLatencyMarksByCycle() {
    var order = [];
    var groups = {};
    for (var i = 0; i < latencyMarks.length; i += 1) {
      var mark = latencyMarks[i];
      if (!mark) continue;
      var key = typeof mark.cycle === "number" ? String(mark.cycle) : "null";
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(mark);
    }
    return order.map(function (key) {
      var bucket = groups[key] || [];
      var generation = null;
      for (var i = 0; i < bucket.length; i += 1) {
        if (typeof bucket[i].generation === "number") generation = bucket[i].generation;
      }
      return {
        cycle: key === "null" ? null : Number(key),
        generation: generation,
        marks: bucket,
        derived: latencyDeriveForMarks(bucket),
      };
    });
  }

  function latencyMarksForGeneration(generation) {
    if (generation === null) return [];
    var out = [];
    for (var i = 0; i < latencyMarks.length; i += 1) {
      var mark = latencyMarks[i];
      if (mark && mark.generation === generation) out.push(mark);
    }
    return out;
  }

  function buildLatencyTurnTimelines() {
    var cycles = groupLatencyMarksByCycle();
    var out = [];
    var transcripts = getTurnTranscripts();
    var transcriptTurnIds = Object.create(null);
    for (var transcriptIndex = 0; transcriptIndex < transcripts.length; transcriptIndex += 1) {
      if (transcripts[transcriptIndex] && transcripts[transcriptIndex].turnId) {
        transcriptTurnIds[transcripts[transcriptIndex].turnId] = true;
      }
    }
    Object.keys(turnDiagnosticsByTurnId).forEach(function (turnId) {
      if (!turnId || transcriptTurnIds[turnId]) return;
      transcripts.push({
        turnId: turnId,
        generation: nullableNumber(turnDiagnosticsByTurnId[turnId] && turnDiagnosticsByTurnId[turnId].generation),
        status: "diagnostic_only",
      });
      transcriptTurnIds[turnId] = true;
    });
    for (var i = 0; i < transcripts.length; i += 1) {
      var entry = transcripts[i];
      if (!entry || !entry.turnId) continue;
      var diag = turnDiagnosticsByTurnId[entry.turnId] || {};
      var generation = nullableNumber(entry.generation);
      var clientSpeechEndToAsrFinalMs = null;
      var serverSpeechEndToAsrFinalMs = null;
      var speechEndToAsrFinalSource = "unavailable";
      var speechEndToAsrFinalConflictMs = null;
      var latencyAttributionWarning = null;
      if (generation === null) generation = nullableNumber(diag.generation);
      var cycle = null;
      for (var c = cycles.length - 1; c >= 0; c -= 1) {
        if (generation !== null && cycles[c].generation === generation) { cycle = cycles[c]; break; }
      }
      var marks = latencyMarksForGeneration(generation);
      if (!marks.length && cycle) marks = cycle.marks;
      var derived = marks.length ? latencyDeriveForMarks(marks) : (cycle ? cycle.derived : {});
      if (derived.speechEndToAsrFinalMs !== undefined) {
        clientSpeechEndToAsrFinalMs = nullableNumber(derived.speechEndToAsrFinalMs);
      }
      serverSpeechEndToAsrFinalMs = durationMs(diag.speechEndedAt, diag.asrFinalReceivedAt);
      if (serverSpeechEndToAsrFinalMs === null) {
        var speechEndToRequestStart = nullableNumber(diag.speechEndToAsrRequestStartMs);
        var requestStartToFinal = nullableNumber(diag.asrRequestStartToFinalMs);
        if (speechEndToRequestStart !== null && requestStartToFinal !== null) {
          serverSpeechEndToAsrFinalMs = speechEndToRequestStart + requestStartToFinal;
        }
      }
      if (serverSpeechEndToAsrFinalMs !== null && diag.asrRequestTimingStatus === "observed") {
        speechEndToAsrFinalSource = "server_asr_timing";
      } else if (clientSpeechEndToAsrFinalMs !== null) {
        speechEndToAsrFinalSource = "client_marks";
      }
      if (clientSpeechEndToAsrFinalMs !== null && serverSpeechEndToAsrFinalMs !== null) {
        speechEndToAsrFinalConflictMs = Math.abs(clientSpeechEndToAsrFinalMs - serverSpeechEndToAsrFinalMs);
        if (speechEndToAsrFinalConflictMs > 500) latencyAttributionWarning = "client_server_speech_end_conflict";
      }
      var audioFirst = firstMark(marks, "audio_chunk_first_sent");
      var audioLast = lastMarkIn(marks, "audio_chunk_last_sent") || lastMarkIn(marks, "owner_speech_candidate_end");
      var asrFinal = lastMarkIn(marks, "asr_final_received");
      var llmText = lastMarkIn(marks, "llm_text_received");
      var ttsReady = lastMarkIn(marks, "tts_audio_uri_received");
      var downloadStart = lastMarkIn(marks, "audio_download_start");
      var downloadReady = lastMarkIn(marks, "audio_download_ready");
      var playbackStart = lastMarkIn(marks, "playback_start");
      var playbackEnd = lastMarkIn(marks, "playback_end");
      var turnFinishedAt = nullableNumber(entry.finishedAt) || nullableNumber(diag.turnFinishedAt);
      var asrFinalAt = nullableNumber(diag.asrFinalReceivedAt) || markTime(asrFinal) || markAt(asrFinal);
      var hasServerResponseTiming = diag.responseTimingObserved === true;
      var postAsrTimingAnchorAt = hasServerResponseTiming ? asrFinalAt : (markTime(asrFinal) || asrFinalAt);
      var llmCompletedAt = nullableNumber(diag.llmRequestEndedAt);
      if (llmCompletedAt === null) llmCompletedAt = nullableNumber(diag.llmCompletedAt) || markTime(llmText) || markAt(llmText);
      var llmRequestStartedAt = nullableNumber(diag.llmRequestStartedAt);
      if (llmRequestStartedAt === null && llmCompletedAt !== null && postAsrTimingAnchorAt !== null) llmRequestStartedAt = postAsrTimingAnchorAt;
      var llmFirstTokenAt = nullableNumber(diag.llmFirstTokenAt);
      var assistantTextReadyAt = nullableNumber(diag.assistantTextReadyAt);
      if (assistantTextReadyAt === null) assistantTextReadyAt = llmCompletedAt;
      var clientAudioArtifactReadyAt = markTime(ttsReady) || nullableNumber(diag.audioArtifactReadyAt) || markAt(ttsReady);
      var serverAudioArtifactReadyAt = nullableNumber(diag.serverAudioArtifactReadyAt);
      var audioArtifactReadyAt = clientAudioArtifactReadyAt !== null ? clientAudioArtifactReadyAt : serverAudioArtifactReadyAt;
      var ttsRequestStartedAt = nullableNumber(diag.ttsRequestStartedAt);
      if (ttsRequestStartedAt === null && audioArtifactReadyAt !== null && llmCompletedAt !== null) ttsRequestStartedAt = llmCompletedAt;
      var ttsFirstChunkStartedAt = nullableNumber(diag.ttsFirstChunkStartedAt);
      var ttsFirstChunkCompletedAt = nullableNumber(diag.ttsFirstChunkCompletedAt);
      var ttsCompletedAt = nullableNumber(diag.ttsRequestEndedAt);
      if (ttsCompletedAt === null) ttsCompletedAt = nullableNumber(diag.ttsCompletedAt) || serverAudioArtifactReadyAt || clientAudioArtifactReadyAt;
      var ttsChunkCount = nullableNumber(diag.ttsChunkCount);
      if (ttsChunkCount === null && audioArtifactReadyAt !== null) ttsChunkCount = 1;
      var ttsProvider = diag.ttsProvider || null;
      var ttsVoice = diag.ttsVoice || null;
      var ttsFormat = diag.ttsFormat || null;
      var ttsInputCharLength = nullableNumber(diag.ttsInputCharLength);
      var ttsInputPreview = previewText(diag.ttsInputPreview || "");
      var ttsChunkingStartedAt = nullableNumber(diag.ttsChunkingStartedAt);
      var ttsChunkingCompletedAt = nullableNumber(diag.ttsChunkingCompletedAt);
      var ttsChunkCharLengths = cloneNumberArray(diag.ttsChunkCharLengths, 16);
      var ttsChunkingStrategy = diag.ttsChunkingStrategy || null;
      var ttsFirstChunkTextPreview = previewText(diag.ttsFirstChunkTextPreview || "");
      var ttsLongestChunkCharLength = nullableNumber(diag.ttsLongestChunkCharLength);
      var ttsChunkDurationsMs = cloneTimingSummary(diag.ttsChunkDurationsMs);
      var ttsChunkDurationP50Ms = nullableNumber(diag.ttsChunkDurationP50Ms);
      var ttsChunkDurationP95Ms = nullableNumber(diag.ttsChunkDurationP95Ms);
      var ttsChunkDurationMaxMs = nullableNumber(diag.ttsChunkDurationMaxMs);
      var ttsSlowestChunkIndex = nullableNumber(diag.ttsSlowestChunkIndex);
      var ttsSlowestChunkDurationMs = nullableNumber(diag.ttsSlowestChunkDurationMs);
      var ttsSlowestChunkCharLength = nullableNumber(diag.ttsSlowestChunkCharLength);
      var ttsMergeStartedAt = nullableNumber(diag.ttsMergeStartedAt);
      var ttsMergeCompletedAt = nullableNumber(diag.ttsMergeCompletedAt);
      if (ttsMergeCompletedAt === null && !hasServerResponseTiming) ttsMergeCompletedAt = audioArtifactReadyAt;
      var ttsMergeDurationMs = nullableNumber(diag.ttsMergeDurationMs);
      if (ttsMergeDurationMs === null) ttsMergeDurationMs = positiveDurationMs(ttsMergeStartedAt, ttsMergeCompletedAt);
      var ttsArtifactWriteStartedAt = nullableNumber(diag.ttsArtifactWriteStartedAt);
      var ttsArtifactWriteCompletedAt = nullableNumber(diag.ttsArtifactWriteCompletedAt);
      var ttsArtifactWriteDurationMs = nullableNumber(diag.ttsArtifactWriteDurationMs);
      if (ttsArtifactWriteDurationMs === null) ttsArtifactWriteDurationMs = positiveDurationMs(ttsArtifactWriteStartedAt, ttsArtifactWriteCompletedAt);
      var playbackAutoplayAttemptAt = nullableNumber(diag.playbackAutoplayAttemptAt);
      var playbackStartedAt = markTime(playbackStart) || nullableNumber(diag.playbackStartedAt) || markAt(playbackStart);
      var playbackEndedAt = markTime(playbackEnd) || nullableNumber(diag.playbackEndedAt) || markAt(playbackEnd);
      var speechStartedAt = nullableNumber(diag.speechStartedAt);
      var speechWindowMs = durationMs(speechStartedAt, nullableNumber(diag.speechEndedAt));
      var asrRequestStarted = diag.asrRequestStarted === true || nullableNumber(diag.asrRequestStartedAt) !== null;
      var asrRequestCompleted = diag.asrRequestCompleted === true || nullableNumber(diag.asrRequestEndedAt) !== null || diag.asrRequestTimingStatus === "observed";
      var asrErrorClass = normalizeAsrErrorClass(diag.asrErrorClass);
      var asrAttempted = diag.asrAttempted === true || asrRequestStarted || asrRequestCompleted || !!asrErrorClass;
      var transcriptFinalActionReceivedAt = nullableNumber(diag.transcriptFinalActionReceivedAt);
      var asrFinalAcceptedAt = nullableNumber(diag.asrFinalAcceptedAt);
      var assistantTurnDispatchQueuedAt = nullableNumber(diag.assistantTurnDispatchQueuedAt);
      var assistantTurnDispatchStartedAt = nullableNumber(diag.assistantTurnDispatchStartedAt);
      var runAssistantTurnStartedAt = nullableNumber(diag.runAssistantTurnStartedAt);
      var asrFinalToLlmRequestStartMs = nullableNumber(diag.asrFinalToLlmRequestStartMs);
      if (asrFinalToLlmRequestStartMs === null) asrFinalToLlmRequestStartMs = positiveDurationMs(asrFinalAt, llmRequestStartedAt);
      var llmRequestDurationMs = nullableNumber(diag.llmRequestDurationMs);
      if (llmRequestDurationMs === null) llmRequestDurationMs = positiveDurationMs(llmRequestStartedAt, llmCompletedAt);
      var llmStartToFirstTokenMs = nullableNumber(diag.llmStartToFirstTokenMs);
      if (llmStartToFirstTokenMs === null) llmStartToFirstTokenMs = positiveDurationMs(llmRequestStartedAt, llmFirstTokenAt);
      var llmFirstTokenToCompleteMs = nullableNumber(diag.llmFirstTokenToCompleteMs);
      if (llmFirstTokenToCompleteMs === null) llmFirstTokenToCompleteMs = positiveDurationMs(llmFirstTokenAt, llmCompletedAt);
      var postAsrHandoffDurationMs = nullableNumber(diag.postAsrHandoffDurationMs);
      if (postAsrHandoffDurationMs === null) postAsrHandoffDurationMs = positiveDurationMs(asrFinalAcceptedAt, llmRequestStartedAt);
      var asrFinalToRunAssistantTurnMs = nullableNumber(diag.asrFinalToRunAssistantTurnMs);
      if (asrFinalToRunAssistantTurnMs === null) asrFinalToRunAssistantTurnMs = positiveDurationMs(asrFinalAcceptedAt, runAssistantTurnStartedAt);
      var runAssistantTurnToLlmRequestMs = nullableNumber(diag.runAssistantTurnToLlmRequestMs);
      if (runAssistantTurnToLlmRequestMs === null) runAssistantTurnToLlmRequestMs = positiveDurationMs(runAssistantTurnStartedAt, llmRequestStartedAt);
      var postAsrHandoffAttributionStatus = diag.postAsrHandoffAttributionStatus || null;
      var postAsrHandoffAttributionReason = diag.postAsrHandoffAttributionReason || null;
      var asrFinalToAssistantTextReadyMs = nullableNumber(diag.asrFinalToAssistantTextReadyMs);
      if (asrFinalToAssistantTextReadyMs === null) asrFinalToAssistantTextReadyMs = positiveDurationMs(postAsrTimingAnchorAt, assistantTextReadyAt);
      var ttsRequestDurationMs = nullableNumber(diag.ttsRequestDurationMs);
      if (ttsRequestDurationMs === null) ttsRequestDurationMs = positiveDurationMs(ttsRequestStartedAt, ttsCompletedAt);
      var llmCompleteToTtsRequestStartMs = nullableNumber(diag.llmCompleteToTtsRequestStartMs);
      if (llmCompleteToTtsRequestStartMs === null) llmCompleteToTtsRequestStartMs = positiveDurationMs(llmCompletedAt, ttsRequestStartedAt);
      var ttsRequestToFirstChunkMs = nullableNumber(diag.ttsRequestToFirstChunkMs);
      if (ttsRequestToFirstChunkMs === null) ttsRequestToFirstChunkMs = positiveDurationMs(ttsRequestStartedAt, ttsFirstChunkStartedAt);
      var ttsRequestToFirstChunkStartMs = nullableNumber(diag.ttsRequestToFirstChunkStartMs);
      if (ttsRequestToFirstChunkStartMs === null) ttsRequestToFirstChunkStartMs = positiveDurationMs(ttsRequestStartedAt, ttsFirstChunkStartedAt);
      var ttsRequestToFirstChunkCompleteMs = nullableNumber(diag.ttsRequestToFirstChunkCompleteMs);
      if (ttsRequestToFirstChunkCompleteMs === null) ttsRequestToFirstChunkCompleteMs = positiveDurationMs(ttsRequestStartedAt, ttsFirstChunkCompletedAt);
      var ttsFirstChunkDurationMs = nullableNumber(diag.ttsFirstChunkDurationMs);
      if (ttsFirstChunkDurationMs === null) ttsFirstChunkDurationMs = positiveDurationMs(ttsFirstChunkStartedAt, ttsFirstChunkCompletedAt);
      var ttsFirstChunkToCompleteMs = nullableNumber(diag.ttsFirstChunkToCompleteMs);
      if (ttsFirstChunkToCompleteMs === null) ttsFirstChunkToCompleteMs = positiveDurationMs(ttsFirstChunkStartedAt || ttsFirstChunkCompletedAt, ttsCompletedAt);
      var ttsCompleteToArtifactReadyMs = nullableNumber(diag.ttsCompleteToArtifactReadyMs);
      if (ttsCompleteToArtifactReadyMs === null) ttsCompleteToArtifactReadyMs = positiveDurationMs(ttsCompletedAt, serverAudioArtifactReadyAt);
      if (ttsCompleteToArtifactReadyMs === null && !hasServerResponseTiming) ttsCompleteToArtifactReadyMs = positiveDurationMs(ttsCompletedAt, audioArtifactReadyAt);
      var ttsFirstChunkCompleteToArtifactReadyMs = nullableNumber(diag.ttsFirstChunkCompleteToArtifactReadyMs);
      if (ttsFirstChunkCompleteToArtifactReadyMs === null) ttsFirstChunkCompleteToArtifactReadyMs = positiveDurationMs(ttsFirstChunkCompletedAt, audioArtifactReadyAt);
      var ttsRequestToArtifactReadyMs = nullableNumber(diag.ttsRequestToArtifactReadyMs);
      if (ttsRequestToArtifactReadyMs === null) ttsRequestToArtifactReadyMs = positiveDurationMs(ttsRequestStartedAt, audioArtifactReadyAt);
      var asrFinalToArtifactReadyMs = nullableNumber(diag.asrFinalToArtifactReadyMs);
      if (asrFinalToArtifactReadyMs === null) asrFinalToArtifactReadyMs = positiveDurationMs(postAsrTimingAnchorAt, hasServerResponseTiming ? serverAudioArtifactReadyAt : audioArtifactReadyAt);
      var audioArtifactReadyToPlaybackStartMs = positiveDurationMs(audioArtifactReadyAt, playbackStartedAt);
      var asrFinalToPlaybackStartMs = positiveDurationMs(postAsrTimingAnchorAt, playbackStartedAt);
      if (asrFinalToPlaybackStartMs === null && asrFinalToArtifactReadyMs !== null && audioArtifactReadyToPlaybackStartMs !== null) {
        asrFinalToPlaybackStartMs = asrFinalToArtifactReadyMs + audioArtifactReadyToPlaybackStartMs;
      }
      var postAsrLatencyWarnings = [];
      var responseTimingWarning = stringOrEmpty(diag.postAsrLatencyWarning);
      if (responseTimingWarning) pushWarning(postAsrLatencyWarnings, responseTimingWarning);
      if (llmCompletedAt !== null && llmFirstTokenAt === null) pushWarning(postAsrLatencyWarnings, "llm_first_token_not_observed");
      if ((serverAudioArtifactReadyAt !== null || audioArtifactReadyAt !== null) && ttsFirstChunkStartedAt === null) pushWarning(postAsrLatencyWarnings, "tts_first_chunk_not_observed");
      if (llmCompletedAt === null && asrFinalAt !== null) pushWarning(postAsrLatencyWarnings, "assistant_text_ready_not_observed");
      if (serverAudioArtifactReadyAt === null && audioArtifactReadyAt === null && llmCompletedAt !== null) pushWarning(postAsrLatencyWarnings, "audio_artifact_ready_not_observed");
      var llmTimingStatus = diag.llmTimingStatus || (llmCompletedAt !== null
        ? (llmFirstTokenAt !== null ? "observed" : "not_observed_non_streaming")
        : "not_available");
      var ttsTimingStatus = diag.ttsTimingStatus || ((serverAudioArtifactReadyAt !== null || audioArtifactReadyAt !== null || ttsCompletedAt !== null)
        ? (ttsFirstChunkStartedAt !== null ? "observed" : "artifact_observed_first_chunk_not_observed")
        : "not_available");
      var dominant = dominantPostAsrLatency({
        asrFinalToLlmRequestStartMs: asrFinalToLlmRequestStartMs,
        llmRequestDurationMs: llmRequestDurationMs,
        llmCompleteToTtsRequestStartMs: llmCompleteToTtsRequestStartMs,
        ttsRequestToFirstChunkMs: ttsRequestToFirstChunkMs,
        ttsRequestDurationMs: ttsRequestDurationMs,
        ttsMergeDurationMs: ttsMergeDurationMs,
        ttsCompleteToArtifactReadyMs: ttsCompleteToArtifactReadyMs,
        audioArtifactReadyToPlaybackStartMs: audioArtifactReadyToPlaybackStartMs,
      });
      var ttsLaterChunkDurationMs = null;
      if (ttsChunkDurationMaxMs !== null && ttsFirstChunkDurationMs !== null && ttsChunkCount !== null && ttsChunkCount > 1) {
        ttsLaterChunkDurationMs = Math.max(0, ttsChunkDurationMaxMs);
      }
      var dominantTts = dominantTtsLatency({
        ttsRequestToFirstChunkStartMs: ttsRequestToFirstChunkStartMs,
        ttsFirstChunkDurationMs: ttsFirstChunkDurationMs,
        ttsLaterChunkDurationMs: ttsLaterChunkDurationMs,
        ttsMergeDurationMs: ttsMergeDurationMs,
        ttsArtifactWriteDurationMs: ttsArtifactWriteDurationMs,
        ttsFirstChunkCompleteToArtifactReadyMs: ttsFirstChunkCompleteToArtifactReadyMs,
      });
      var dominantTtsLatencyBucket = diag.dominantTtsLatencyBucket || dominantTts.bucket;
      var ttsLatencyWarning = diag.ttsLatencyWarning || null;
      var ttsFirstAudioAvailableDuringSynthesis = typeof diag.ttsFirstAudioAvailableDuringSynthesis === "boolean"
        ? diag.ttsFirstAudioAvailableDuringSynthesis
        : null;
      var dominantBucket = diag.dominantPostAsrLatencyBucket || dominant.bucket;
      var dominantPostAsrLatencyMs = nullableNumber(diag.dominantPostAsrLatencyMs);
      if (dominantPostAsrLatencyMs === null) dominantPostAsrLatencyMs = dominant.value;
      var postAsrTimingCompleteness = diag.postAsrTimingCompleteness || responseTimingCompleteness(llmTimingStatus, ttsTimingStatus, hasServerResponseTiming);
      var turnSegmentPlaybackRecords = segmentPlaybackRecordsForTurn(entry.turnId);
      var turnPresenceMicroResponseRecords = presenceMicroResponsePlaybackRecordsForTurn(entry.turnId);
      var firstPresenceMicroResponseRecord = turnPresenceMicroResponseRecords.length ? turnPresenceMicroResponseRecords[0] : null;
      var firstSegmentRecord = turnSegmentPlaybackRecords.length ? turnSegmentPlaybackRecords[0] : null;
      var firstSegmentArtifactReadyAt = nullableNumber(diag.ttsFirstSegmentArtifactReadyAt) || nullableNumber(firstSegmentRecord && firstSegmentRecord.readyAt);
      var firstSegmentPlaybackStartedAt = nullableNumber(diag.ttsFirstSegmentPlaybackStartedAt) || nullableNumber(firstSegmentRecord && firstSegmentRecord.startedAt);
      var firstSegmentPlaybackEndedAt = nullableNumber(diag.ttsFirstSegmentPlaybackEndedAt) || nullableNumber(firstSegmentRecord && firstSegmentRecord.endedAt);
      var streamingVoiceState = readTtsStreamingVerticalSliceState(globalScope);
      out.push({
        turnId: entry.turnId,
        generation: generation,
        streamingVoiceRequested: streamingVoiceState.requested,
        streamingVoiceEnabled: streamingVoiceState.enabled,
        streamingVoiceFlagSource: streamingVoiceState.source,
        streamingVoiceDisabledReason: streamingVoiceState.disabledReason,
        segmentPlaybackQueueEnabled: streamingVoiceState.segmentPlaybackQueueEnabled,
        segmentPlaybackDisabledReason: streamingVoiceState.segmentPlaybackDisabledReason,
        segmentPlaybackRecords: turnSegmentPlaybackRecords,
        segmentPlaybackRecordCount: turnSegmentPlaybackRecords.length,
        segmentArtifactCount: nullableNumber(diag.segmentArtifactCount),
        ttsFirstSegmentArtifactReadyAt: firstSegmentArtifactReadyAt,
        ttsFirstSegmentPlaybackAttemptedAt: nullableNumber(diag.ttsFirstSegmentPlaybackAttemptedAt),
        ttsFirstSegmentPlaybackStartedAt: firstSegmentPlaybackStartedAt,
        ttsFirstSegmentPlaybackRejectedAt: nullableNumber(diag.ttsFirstSegmentPlaybackRejectedAt),
        ttsFirstSegmentPlaybackEndedAt: firstSegmentPlaybackEndedAt,
        ttsFirstSegmentReadyToPlaybackStartMs: durationMs(firstSegmentArtifactReadyAt, firstSegmentPlaybackStartedAt),
        finalArtifactDeferredForSegment: diag.finalArtifactDeferredForSegment === true,
        finalArtifactDeferredReason: diag.finalArtifactDeferredReason || null,
        finalArtifactDeferredAt: nullableNumber(diag.finalArtifactDeferredAt),
        finalArtifactDeferredCount: nullableNumber(diag.finalArtifactDeferredCount),
        segmentPlaybackTruthStatus: diag.segmentPlaybackTruthStatus || (turnSegmentPlaybackRecords.length ? "truthful" : null),
        firstSpeakableChunkDecision: diag.firstSpeakableChunkDecision || null,
        firstSpeakableChunkReason: diag.firstSpeakableChunkReason || null,
        firstSpeakableChunkPolicyVersion: diag.firstSpeakableChunkPolicyVersion || null,
        firstSpeakableChunkDetectedAt: nullableNumber(diag.firstSpeakableChunkDetectedAt),
        firstSpeakableChunkVerifiedAt: nullableNumber(diag.firstSpeakableChunkVerifiedAt),
        firstSpeakableChunkRejectedClass: diag.firstSpeakableChunkRejectedClass || null,
        firstSpeakableChunkTransformClass: diag.firstSpeakableChunkTransformClass || null,
        firstSpeakableChunkTextCharLength: nullableNumber(diag.firstSpeakableChunkTextCharLength),
        earlyTtsRequestStartedAt: nullableNumber(diag.earlyTtsRequestStartedAt),
        earlyTtsFirstChunkStartedAt: nullableNumber(diag.earlyTtsFirstChunkStartedAt),
        earlyTtsFirstChunkCompletedAt: nullableNumber(diag.earlyTtsFirstChunkCompletedAt),
        earlyTtsRequestEndedAt: nullableNumber(diag.earlyTtsRequestEndedAt),
        earlyTtsRequestDurationMs: nullableNumber(diag.earlyTtsRequestDurationMs),
        earlyTtsSegmentId: diag.earlyTtsSegmentId || null,
        earlyTtsTextClass: diag.earlyTtsTextClass || null,
        earlyTtsSuppressedReason: diag.earlyTtsSuppressedReason || null,
        earlyTtsBeforeFinalPayload: typeof diag.earlyTtsBeforeFinalPayload === "boolean" ? diag.earlyTtsBeforeFinalPayload : null,
        earlyTtsServerCompleted: diag.earlyTtsServerCompleted === true,
        earlyTtsChunkEmitted: diag.earlyTtsChunkEmitted === true,
        earlyTtsPlaybackTruthStatus: diag.earlyTtsPlaybackTruthStatus || null,
        earlyTtsPlaybackStartedAt: nullableNumber(diag.earlyTtsPlaybackStartedAt),
        earlyTtsPlaybackEndedAt: nullableNumber(diag.earlyTtsPlaybackEndedAt),
        earlyTtsPlaybackTruthReceived: nullableBoolean(diag.earlyTtsPlaybackTruthReceived),
        earlyTtsPlaybackTruthMatched: nullableBoolean(diag.earlyTtsPlaybackTruthMatched),
        earlyTtsPlaybackTruthServerReceived: nullableBoolean(diag.earlyTtsPlaybackTruthServerReceived),
        earlyTtsPlaybackTruthServerMatched: nullableBoolean(diag.earlyTtsPlaybackTruthServerMatched),
        earlyTtsPlaybackTruthWaitMs: nullableNumber(diag.earlyTtsPlaybackTruthWaitMs),
        earlyTtsPlaybackTruthWaitResult: diag.earlyTtsPlaybackTruthWaitResult || null,
        earlyTtsPlaybackTruthKey: diag.earlyTtsPlaybackTruthKey || null,
        earlyTtsReconciliationStatus: diag.earlyTtsReconciliationStatus || null,
        finalTtsReconciliationDecision: diag.finalTtsReconciliationDecision || null,
        finalTtsReconciliationReason: diag.finalTtsReconciliationReason || null,
        finalTtsContinuationHandoffDecision: diag.finalTtsContinuationHandoffDecision || null,
        finalTtsContinuationHandoffReason: diag.finalTtsContinuationHandoffReason || null,
        finalTtsPrefixRemovalAllowed: diag.finalTtsPrefixRemovalAllowed === true,
        finalTtsDuplicateType: diag.finalTtsDuplicateType || null,
        finalTtsContinuationMode: diag.finalTtsContinuationMode || null,
        finalTtsContinuationTextGenerated: diag.finalTtsContinuationTextGenerated === true,
        finalTtsSkippedBecauseEarlyCoveredFullFinal: diag.finalTtsSkippedBecauseEarlyCoveredFullFinal === true,
        earlyTtsPlayedTextCharLength: nullableNumber(diag.earlyTtsPlayedTextCharLength),
        earlyTtsPlayedTextLengthClass: diag.earlyTtsPlayedTextLengthClass || null,
        finalTtsPreReconciliationTextCharLength: nullableNumber(diag.finalTtsPreReconciliationTextCharLength),
        finalTtsPostReconciliationTextCharLength: nullableNumber(diag.finalTtsPostReconciliationTextCharLength),
        finalTtsRequestTextLengthClass: diag.finalTtsRequestTextLengthClass || null,
        earlyTtsPlaybackEndToFinalTtsRequestStartMs: nullableNumber(diag.earlyTtsPlaybackEndToFinalTtsRequestStartMs),
        finalTtsPrefixRemovalApplied: diag.finalTtsPrefixRemovalApplied === true,
        finalTtsPrefixRemovalReason: diag.finalTtsPrefixRemovalReason || null,
        finalTtsPrefixDuplicateRisk: diag.finalTtsPrefixDuplicateRisk === true,
        presenceMicroResponsePlaybackRecords: turnPresenceMicroResponseRecords,
        presenceMicroResponsePlaybackRecordCount: turnPresenceMicroResponseRecords.length,
        presenceMicroResponseAssetId: diag.presenceMicroResponseAssetId || (firstPresenceMicroResponseRecord && firstPresenceMicroResponseRecord.assetId) || null,
        presenceMicroResponseTruthStatus: diag.presenceMicroResponseTruthStatus || (firstPresenceMicroResponseRecord && firstPresenceMicroResponseRecord.played ? "played_truthful" : null),
        presenceMicroResponsePlaybackRequestedAt: nullableNumber(diag.presenceMicroResponsePlaybackRequestedAt),
        presenceMicroResponsePlaybackStartedAt: nullableNumber(diag.presenceMicroResponsePlaybackStartedAt) || nullableNumber(firstPresenceMicroResponseRecord && firstPresenceMicroResponseRecord.startedAt),
        presenceMicroResponsePlaybackEndedAt: nullableNumber(diag.presenceMicroResponsePlaybackEndedAt) || nullableNumber(firstPresenceMicroResponseRecord && firstPresenceMicroResponseRecord.endedAt),
        presenceMicroResponsePlaybackCanceledAt: nullableNumber(diag.presenceMicroResponsePlaybackCanceledAt) || nullableNumber(firstPresenceMicroResponseRecord && firstPresenceMicroResponseRecord.canceledAt),
        presenceMicroResponsePlaybackEndReason: diag.presenceMicroResponsePlaybackEndReason || (firstPresenceMicroResponseRecord && firstPresenceMicroResponseRecord.playbackEndReason) || null,
        presenceMicroResponseCancelReason: diag.presenceMicroResponseCancelReason || (firstPresenceMicroResponseRecord && firstPresenceMicroResponseRecord.presenceMicroResponseCancelReason) || null,
        presenceMicroResponseNoSelfTriggerStatus: diag.presenceMicroResponseNoSelfTriggerStatus || (firstPresenceMicroResponseRecord && firstPresenceMicroResponseRecord.noSelfTriggerStatus) || null,
        presenceMicroResponseCooldownStatus: diag.presenceMicroResponseCooldownStatus || (firstPresenceMicroResponseRecord && firstPresenceMicroResponseRecord.cooldownStatus) || null,
        presenceMicroResponseRiskGateStatus: diag.presenceMicroResponseRiskGateStatus || (firstPresenceMicroResponseRecord && firstPresenceMicroResponseRecord.riskGateStatus) || null,
        presenceMicroResponseMainResponsePolicy: diag.presenceMicroResponseMainResponsePolicy || (firstPresenceMicroResponseRecord && firstPresenceMicroResponseRecord.mainResponsePolicy) || null,
        cycle: cycle ? cycle.cycle : null,
        micStartRequestedAt: nullableNumber(ownerVoiceCaptureReadiness.micStartRequestedAt),
        captureSessionStartedAt: nullableNumber(ownerVoiceCaptureReadiness.captureSessionStartedAt),
        micStartedAt: nullableNumber(ownerVoiceCaptureReadiness.micStartedAt),
        micReadyToSpeechStartMs: durationMs(ownerVoiceCaptureReadiness.micStartedAt, speechStartedAt),
        captureReadyToSpeechStartMs: durationMs(ownerVoiceCaptureReadiness.captureSessionStartedAt, speechStartedAt),
        speechStartedAt: speechStartedAt,
        speechEndedAt: nullableNumber(diag.speechEndedAt),
        speechWindowMs: speechWindowMs,
        firstAudioFrameAt: markAt(audioFirst),
        lastAudioFrameAt: markAt(audioLast),
        speechDurationMs: (audioFirst && audioLast && isFinite(audioLast.t - audioFirst.t)) ? (audioLast.t - audioFirst.t) : null,
        asrRequestStartedAt: nullableNumber(diag.asrRequestStartedAt),
        asrRequestEndedAt: nullableNumber(diag.asrRequestEndedAt),
        asrProviderQueuedAt: nullableNumber(diag.asrProviderQueuedAt),
        asrProviderStartedAt: nullableNumber(diag.asrProviderStartedAt),
        asrProviderEndedAt: nullableNumber(diag.asrProviderEndedAt),
        asrProviderDurationMs: nullableNumber(diag.asrProviderDurationMs),
        speechEndToAsrRequestStartMs: nullableNumber(diag.speechEndToAsrRequestStartMs),
        asrRequestDurationMs: nullableNumber(diag.asrRequestDurationMs),
        asrRequestStartToFinalMs: nullableNumber(diag.asrRequestStartToFinalMs),
        asrRequestTimingStatus: diag.asrRequestTimingStatus || "not_observed_client_only_no_server_provider_timestamps",
        asrProviderTimingStatus: diag.asrProviderTimingStatus || "not_observed_provider_black_box",
        asrFinalAt: asrFinalAt,
        asrFinalReceivedAt: nullableNumber(diag.asrFinalReceivedAt),
        transcriptFinalMergedAt: nullableNumber(diag.transcriptFinalMergedAt),
        asrFinalMergeSource: diag.asrFinalMergeSource || null,
        finalMergeDurationMs: nullableNumber(diag.finalMergeDurationMs),
        partialCountAtFinal: nullableNumber(diag.partialCountAtFinal),
        asrFinalTextPreview: diag.asrFinalTextPreview || "",
        asrAttempted: asrAttempted,
        asrRequestStarted: asrRequestStarted,
        asrRequestCompleted: asrRequestCompleted,
        asrErrorClass: asrErrorClass,
        asrAbortDetected: diag.asrAbortDetected === true,
        asrTimeoutDetected: diag.asrTimeoutDetected === true,
        asrEmptyAfterFailure: diag.asrEmptyAfterFailure === true,
        asrFailureSuppressedAsEmpty: diag.asrFailureSuppressedAsEmpty === true,
        speechEndToAsrFinalMs: speechEndToAsrFinalSource === "server_asr_timing"
          ? serverSpeechEndToAsrFinalMs
          : clientSpeechEndToAsrFinalMs,
        clientSpeechEndToAsrFinalMs: clientSpeechEndToAsrFinalMs,
        serverSpeechEndToAsrFinalMs: serverSpeechEndToAsrFinalMs,
        speechEndToAsrFinalSource: speechEndToAsrFinalSource,
        speechEndToAsrFinalConflictMs: speechEndToAsrFinalConflictMs,
        latencyAttributionWarning: latencyAttributionWarning,
        firstTranscriptPartialAt: nullableNumber(diag.firstTranscriptPartialAt),
        lastTranscriptPartialAt: nullableNumber(diag.lastTranscriptPartialAt),
        transcriptFinalAt: nullableNumber(diag.transcriptFinalAt),
        partialCount: diag.partialCount || 0,
        partialSequencePreview: (diag.partialSequencePreview || []).slice(),
        firstTranscriptPartialPreview: diag.firstTranscriptPartialPreview || "",
        lastTranscriptPartialPreview: diag.lastTranscriptPartialPreview || "",
        finalTextPreview: diag.finalTextPreview || previewText(entry.transcriptTextFinal),
        finalMergeSource: diag.finalMergeSource || "unknown",
        finalMergeChangedText: diag.finalMergeChangedText === true,
        exportSelectedFullerText: diag.exportSelectedFullerText === true,
        userTextDiffersFromRawFinal: diag.userTextDiffersFromRawFinal === true,
        duplicatePhraseDetected: diag.duplicatePhraseDetected === true,
        memoryWriteAttempted: diag.memoryWriteAttempted === true,
        memoryWriteSucceeded: diag.memoryWriteSucceeded === true,
        memoryWriteStatus: diag.memoryWriteStatus || null,
        memoryWriteTypes: Array.isArray(diag.memoryWriteTypes) ? diag.memoryWriteTypes.slice() : [],
        memoryWriteCount: nullableNumber(diag.memoryWriteCount),
        memoryWriteErrorType: diag.memoryWriteErrorType || null,
        memoryRetrieveAttempted: diag.memoryRetrieveAttempted === true,
        memoryRetrieveStartedAt: nullableNumber(diag.memoryRetrieveStartedAt),
        memoryRetrieveCompletedAt: nullableNumber(diag.memoryRetrieveCompletedAt),
        memoryRetrieveDurationMs: nullableNumber(diag.memoryRetrieveDurationMs),
        memoryRetrieveStatus: diag.memoryRetrieveStatus || null,
        memoryRetrieveErrorType: diag.memoryRetrieveErrorType || null,
        memoryRetrievedRecentTurnCount: nullableNumber(diag.memoryRetrievedRecentTurnCount),
        memoryRetrievedEpisodicCount: nullableNumber(diag.memoryRetrievedEpisodicCount),
        memoryRetrievedProfileFactCount: nullableNumber(diag.memoryRetrievedProfileFactCount),
        memoryHandoffSummaryPresent: diag.memoryHandoffSummaryPresent === true,
        memoryContextBuilt: diag.memoryContextBuilt === true,
        memoryContextCharLength: nullableNumber(diag.memoryContextCharLength),
        memoryContextRecentTurnsCount: nullableNumber(diag.memoryContextRecentTurnsCount),
        memoryContextEpisodicRecallsCount: nullableNumber(diag.memoryContextEpisodicRecallsCount),
        memoryContextProfileFactsCount: nullableNumber(diag.memoryContextProfileFactsCount),
        memoryContextHandoffSummaryPresent: diag.memoryContextHandoffSummaryPresent === true,
        memoryTopPreview: previewText(diag.memoryTopPreview || "", 80),
        providerReceivedMemoryContext: diag.providerReceivedMemoryContext === true,
        providerMemoryContextCharLength: nullableNumber(diag.providerMemoryContextCharLength),
        providerMemoryContextUsedInPrompt: diag.providerMemoryContextUsedInPrompt === true,
        providerMemoryInjectionStatus: diag.providerMemoryInjectionStatus || null,
        providerMemoryInjectionReason: diag.providerMemoryInjectionReason || null,
        memoryPromptInjectionEnabled: diag.memoryPromptInjectionEnabled === true,
        memoryContextProvided: diag.memoryContextProvided === true,
        memoryPromptInjectionStatus: diag.memoryPromptInjectionStatus || null,
        memoryPromptInjectionReason: diag.memoryPromptInjectionReason || null,
        memoryPromptSectionCount: nullableNumber(diag.memoryPromptSectionCount),
        memoryPromptCharLength: nullableNumber(diag.memoryPromptCharLength),
        memoryPromptFingerprint: diag.memoryPromptFingerprint || null,
        memoryPromptSourceCounts: cloneMemoryPromptSourceCounts(diag.memoryPromptSourceCounts),
        memoryPromptTruncated: diag.memoryPromptTruncated === true,
        memoryPromptMaxChars: nullableNumber(diag.memoryPromptMaxChars),
        minContentSuppressed: diag.minContentSuppressed === true,
        minContentSuppressedAt: nullableNumber(diag.minContentSuppressedAt),
        minContentSuppressionReason: diag.minContentSuppressionReason || null,
        minContentLength: nullableNumber(diag.minContentLength),
        minContentCoreLength: nullableNumber(diag.minContentCoreLength),
        turnStartedAt: nullableNumber(entry.startedAt) || nullableNumber(diag.turnStartedAt),
        turnFinishedAt: turnFinishedAt,
        turnStatus: entry.status || diag.turnStatus || "",
        interruptedAt: nullableNumber(diag.interruptedAt),
        canceledAt: nullableNumber(diag.canceledAt),
        llmRequestStartedAt: llmRequestStartedAt,
        llmFirstTokenAt: llmFirstTokenAt,
        llmRequestEndedAt: llmCompletedAt,
        llmCompletedAt: llmCompletedAt,
        transcriptFinalActionReceivedAt: transcriptFinalActionReceivedAt,
        asrFinalAcceptedAt: asrFinalAcceptedAt,
        assistantTurnDispatchQueuedAt: assistantTurnDispatchQueuedAt,
        assistantTurnDispatchStartedAt: assistantTurnDispatchStartedAt,
        runAssistantTurnStartedAt: runAssistantTurnStartedAt,
        asrFinalToLlmRequestStartMs: asrFinalToLlmRequestStartMs,
        asrFinalToLlmStartMs: asrFinalToLlmRequestStartMs,
        postAsrHandoffDurationMs: postAsrHandoffDurationMs,
        asrFinalToRunAssistantTurnMs: asrFinalToRunAssistantTurnMs,
        runAssistantTurnToLlmRequestMs: runAssistantTurnToLlmRequestMs,
        postAsrHandoffAttributionStatus: postAsrHandoffAttributionStatus,
        postAsrHandoffAttributionReason: postAsrHandoffAttributionReason,
        llmStartToFirstTokenMs: llmStartToFirstTokenMs,
        llmFirstTokenToCompleteMs: llmFirstTokenToCompleteMs,
        llmRequestDurationMs: llmRequestDurationMs,
        llmDurationMs: llmRequestDurationMs,
        llmTimingStatus: llmTimingStatus,
        llmProvider: diag.llmProvider || null,
        llmModel: diag.llmModel || null,
        llmRoute: diag.llmRoute || null,
        llmMaxOutputTokens: nullableNumber(diag.llmMaxOutputTokens),
        llmTimeoutMs: nullableNumber(diag.llmTimeoutMs),
        llmFinishReason: diag.llmFinishReason || null,
        llmStopReason: diag.llmStopReason || null,
        llmStopSequence: diag.llmStopSequence || null,
        llmUsageInputTokens: nullableNumber(diag.llmUsageInputTokens),
        llmUsageOutputTokens: nullableNumber(diag.llmUsageOutputTokens),
        llmUsageTotalTokens: nullableNumber(diag.llmUsageTotalTokens),
        llmUsageStatus: diag.llmUsageStatus || null,
        llmOutputCharLength: nullableNumber(diag.llmOutputCharLength),
        llmOutputPreview: previewText(diag.llmOutputPreview || ""),
        llmOutputEndingPreview: previewText(diag.llmOutputEndingPreview || ""),
        llmOutputLooksTruncated: diag.llmOutputLooksTruncated === true,
        llmOutputTruncationReason: diag.llmOutputTruncationReason || null,
        assistantTextCharLength: nullableNumber(diag.assistantTextCharLength),
        ttsRequestTextCharLength: nullableNumber(diag.ttsRequestTextCharLength),
        assistantTextEqualsTtsRequestText: diag.assistantTextEqualsTtsRequestText === true,
        ttsRequestTextPreview: previewText(diag.ttsRequestTextPreview || ""),
        llmToTtsTextChanged: diag.llmToTtsTextChanged === true,
        llmToTtsTextChangeReason: diag.llmToTtsTextChangeReason || null,
        assistantTextReadyAt: assistantTextReadyAt,
        asrFinalToAssistantTextReadyMs: asrFinalToAssistantTextReadyMs,
        assistantTextPreview: diag.assistantTextPreview || previewText(entry.assistantText),
        assistantTextLength: nullableNumber(diag.assistantTextLength),
        ttsRequestStartedAt: ttsRequestStartedAt,
        ttsProvider: ttsProvider,
        ttsVoice: ttsVoice,
        ttsFormat: ttsFormat,
        ttsInputCharLength: ttsInputCharLength,
        ttsInputPreview: ttsInputPreview,
        ttsSpeechNormalizationEnabled: diag.ttsSpeechNormalizationEnabled === true,
        ttsSpeechNormalizationChanged: diag.ttsSpeechNormalizationChanged === true,
        ttsSpeechNormalizationRulesApplied: Array.isArray(diag.ttsSpeechNormalizationRulesApplied) ? diag.ttsSpeechNormalizationRulesApplied.slice() : [],
        ttsOriginalRequestTextCharLength: nullableNumber(diag.ttsOriginalRequestTextCharLength),
        ttsSpeechTextCharLength: nullableNumber(diag.ttsSpeechTextCharLength),
        ttsSpeechTextPreview: previewText(diag.ttsSpeechTextPreview || ""),
        ttsSpeechTextChangedReason: diag.ttsSpeechTextChangedReason || null,
        ttsMarkdownLikeInputDetected: diag.ttsMarkdownLikeInputDetected === true,
        ttsChunkingStartedAt: ttsChunkingStartedAt,
        ttsChunkingCompletedAt: ttsChunkingCompletedAt,
        ttsChunkCharLengths: ttsChunkCharLengths,
        ttsChunkingStrategy: ttsChunkingStrategy,
        ttsFirstChunkTextPreview: ttsFirstChunkTextPreview,
        ttsLongestChunkCharLength: ttsLongestChunkCharLength,
        ttsFirstChunkStartedAt: ttsFirstChunkStartedAt,
        ttsFirstChunkCompletedAt: ttsFirstChunkCompletedAt,
        ttsRequestEndedAt: ttsCompletedAt,
        ttsCompletedAt: ttsCompletedAt,
        ttsRequestDurationMs: ttsRequestDurationMs,
        ttsDurationMs: ttsRequestDurationMs,
        llmCompleteToTtsRequestStartMs: llmCompleteToTtsRequestStartMs,
        ttsRequestToFirstChunkMs: ttsRequestToFirstChunkMs,
        ttsRequestToFirstChunkStartMs: ttsRequestToFirstChunkStartMs,
        ttsRequestToFirstChunkCompleteMs: ttsRequestToFirstChunkCompleteMs,
        ttsFirstChunkDurationMs: ttsFirstChunkDurationMs,
        ttsFirstChunkToCompleteMs: ttsFirstChunkToCompleteMs,
        ttsChunkCount: ttsChunkCount,
        ttsChunkDurationsMs: ttsChunkDurationsMs,
        ttsChunkDurationP50Ms: ttsChunkDurationP50Ms,
        ttsChunkDurationP95Ms: ttsChunkDurationP95Ms,
        ttsChunkDurationMaxMs: ttsChunkDurationMaxMs,
        ttsSlowestChunkIndex: ttsSlowestChunkIndex,
        ttsSlowestChunkDurationMs: ttsSlowestChunkDurationMs,
        ttsSlowestChunkCharLength: ttsSlowestChunkCharLength,
        ttsMergeStartedAt: ttsMergeStartedAt,
        ttsMergeCompletedAt: ttsMergeCompletedAt,
        ttsMergeDurationMs: ttsMergeDurationMs,
        ttsArtifactWriteStartedAt: ttsArtifactWriteStartedAt,
        ttsArtifactWriteCompletedAt: ttsArtifactWriteCompletedAt,
        ttsArtifactWriteDurationMs: ttsArtifactWriteDurationMs,
        dominantTtsLatencyBucket: dominantTtsLatencyBucket,
        ttsLatencyWarning: ttsLatencyWarning,
        ttsFirstAudioAvailableDuringSynthesis: ttsFirstAudioAvailableDuringSynthesis,
        ttsTimingStatus: ttsTimingStatus,
        serverAudioArtifactReadyAt: serverAudioArtifactReadyAt,
        audioArtifactReadyAt: audioArtifactReadyAt,
        turnFinishedToAudioArtifactReadyMs: positiveDurationMs(turnFinishedAt, audioArtifactReadyAt),
        ttsCompleteToArtifactReadyMs: ttsCompleteToArtifactReadyMs,
        ttsFirstChunkCompleteToArtifactReadyMs: ttsFirstChunkCompleteToArtifactReadyMs,
        ttsRequestToArtifactReadyMs: ttsRequestToArtifactReadyMs,
        asrFinalToArtifactReadyMs: asrFinalToArtifactReadyMs,
        audioDownloadStartedAt: markTime(downloadStart) || markAt(downloadStart),
        audioDownloadReadyAt: markTime(downloadReady) || markAt(downloadReady),
        audioDownloadMs: derived.audioDownloadMs === undefined ? null : derived.audioDownloadMs,
        playbackAutoplayAttemptAt: playbackAutoplayAttemptAt,
        playbackStartedAt: playbackStartedAt,
        audioArtifactReadyToPlaybackStartMs: audioArtifactReadyToPlaybackStartMs,
        asrFinalToPlaybackStartMs: asrFinalToPlaybackStartMs,
        playbackEndedAt: playbackEndedAt,
        playbackEndReason: entry.playbackEndReason || diag.playbackEndReason || null,
        playbackDurationMs: derived.playbackDurationMs === undefined ? null : derived.playbackDurationMs,
        snapshotBytesRatio: null,
        debugSnapshotCount: diag.debugSnapshotCount || 0,
        shortPauseCount: diag.shortPauseCount || 0,
        longPauseCount: diag.longPauseCount || 0,
        dominantPostAsrLatencyBucket: dominantBucket,
        dominantPostAsrLatencyMs: dominantPostAsrLatencyMs,
        postAsrLatencyWarning: postAsrLatencyWarnings.length ? postAsrLatencyWarnings.join(";") : null,
        postAsrTimingCompleteness: postAsrTimingCompleteness,
        longFormNarrativeHandoffEvalEnabled: diag.longFormNarrativeHandoffEvalEnabled === true,
        longFormNarrativeHandoffPolicyStatus: diag.longFormNarrativeHandoffPolicyStatus || null,
        longFormNarrativeHandoffMode: diag.longFormNarrativeHandoffMode || null,
        longFormNarrativeHandoffPolicyVersion: diag.longFormNarrativeHandoffPolicyVersion || null,
        storyConversationalHandoffPresent: typeof diag.storyConversationalHandoffPresent === "boolean" ? diag.storyConversationalHandoffPresent : null,
        longFormRelationalReentryPresent: typeof diag.longFormRelationalReentryPresent === "boolean" ? diag.longFormRelationalReentryPresent : null,
        endingReturnsToUser: typeof diag.endingReturnsToUser === "boolean" ? diag.endingReturnsToUser : null,
        genericAssistantEndingDetected: typeof diag.genericAssistantEndingDetected === "boolean" ? diag.genericAssistantEndingDetected : null,
        articleLikeStructureDetected: typeof diag.articleLikeStructureDetected === "boolean" ? diag.articleLikeStructureDetected : null,
        taskCompletionEndingDetected: typeof diag.taskCompletionEndingDetected === "boolean" ? diag.taskCompletionEndingDetected : null,
        ownerUxFeelsLikeReadingRisk: typeof diag.ownerUxFeelsLikeReadingRisk === "boolean" ? diag.ownerUxFeelsLikeReadingRisk : null,
        ownerUxFeelsConversationalSignal: typeof diag.ownerUxFeelsConversationalSignal === "boolean" ? diag.ownerUxFeelsConversationalSignal : null,
        maxContinuousMonologueSentenceCount: nullableNumber(diag.maxContinuousMonologueSentenceCount),
        speakableSentenceLengthP95: nullableNumber(diag.speakableSentenceLengthP95),
        longFormNarrativeHandoffWarnings: Array.isArray(diag.longFormNarrativeHandoffWarnings) ? diag.longFormNarrativeHandoffWarnings.slice(0, 16) : [],
        longFormNarrativeHandoffShapingEnabled: diag.longFormNarrativeHandoffShapingEnabled === true,
        longFormNarrativeHandoffShapingCandidatePresent: diag.longFormNarrativeHandoffShapingCandidatePresent === true,
        longFormNarrativeHandoffShapingMode: diag.longFormNarrativeHandoffShapingMode || null,
        longFormNarrativeHandoffShapingReason: diag.longFormNarrativeHandoffShapingReason || null,
        longFormNarrativeHandoffOriginalTextHash: diag.longFormNarrativeHandoffOriginalTextHash || null,
        longFormNarrativeHandoffProposedEndingKind: diag.longFormNarrativeHandoffProposedEndingKind || null,
        longFormNarrativeHandoffProposedAction: diag.longFormNarrativeHandoffProposedAction || null,
        longFormNarrativeHandoffCandidateTone: diag.longFormNarrativeHandoffCandidateTone || null,
        longFormNarrativeHandoffCandidateRisk: diag.longFormNarrativeHandoffCandidateRisk || null,
        longFormNarrativeHandoffWouldRewrite: diag.longFormNarrativeHandoffWouldRewrite === true,
        longFormNarrativeHandoffRewriteApplied: diag.longFormNarrativeHandoffRewriteApplied === true,
        longFormNarrativeDebugReviewEnabled: diag.longFormNarrativeDebugReviewEnabled === true,
        longFormNarrativeDebugReviewCandidatePresent: diag.longFormNarrativeDebugReviewCandidatePresent === true,
        longFormNarrativeDebugReviewPreviewOnly: diag.longFormNarrativeDebugReviewPreviewOnly === true,
        longFormNarrativeDebugReviewSource: diag.longFormNarrativeDebugReviewSource || null,
        longFormNarrativeDebugReviewOriginalHash: diag.longFormNarrativeDebugReviewOriginalHash || null,
        longFormNarrativeDebugReviewCandidateHash: diag.longFormNarrativeDebugReviewCandidateHash || null,
        longFormNarrativeDebugReviewCandidateTextPreview: diag.longFormNarrativeDebugReviewCandidateTextPreview || null,
        longFormNarrativeDebugReviewReason: diag.longFormNarrativeDebugReviewReason || null,
        longFormNarrativeDebugReviewAntiRepetitionRisk: diag.longFormNarrativeDebugReviewAntiRepetitionRisk || null,
        longFormNarrativeDebugReviewGuardBlocked: diag.longFormNarrativeDebugReviewGuardBlocked === true,
        longFormNarrativeDebugReviewBlockedReason: diag.longFormNarrativeDebugReviewBlockedReason || null,
        longFormNarrativeDebugReviewOwnerDecision: diag.longFormNarrativeDebugReviewOwnerDecision || null,
        longFormNarrativeDebugReviewWouldApply: diag.longFormNarrativeDebugReviewWouldApply === true,
        longFormNarrativeDebugReviewApplied: diag.longFormNarrativeDebugReviewApplied === true,
        longFormNarrativeDebugReviewRewriteApplied: diag.longFormNarrativeDebugReviewRewriteApplied === true,
        longFormNarrativeDebugReviewRewriteApplyEnabled: diag.longFormNarrativeDebugReviewRewriteApplyEnabled === true,
        longFormNarrativeDebugReviewSpeakableRewriteEnabled: diag.longFormNarrativeDebugReviewSpeakableRewriteEnabled === true,
        longFormNarrativeDebugReviewTtsRewriteEnabled: diag.longFormNarrativeDebugReviewTtsRewriteEnabled === true,
        evidenceStatus: hasServerResponseTiming ? "server_response_timing_with_client_playback" : "client_observed_export_only",
      });
    }
    return out;
  }

  function latencyExport() {
    return JSON.stringify({
      version: VERSION,
      enabled: isLatencyEnabled(globalScope),
      marks: latencyMarks.slice(),
      derived: latencyDerive(),
      byCycle: latencyDeriveByCycle(),
      turnTimelines: buildLatencyTurnTimelines(),
    }, null, 2);
  }

  var latencyApi = {
    markers: LATENCY_MARKERS,
    windowGate: LATENCY_WINDOW_GATE,
    isEnabled: isLatencyEnabled,
    mark: latencyMark,
    derive: latencyDerive,
    deriveByCycle: latencyDeriveByCycle,
    bumpCycle: latencyBumpCycle,
    getCycle: function () { return latencyCycleId; },
    reset: latencyReset,
    "export": latencyExport,
    getMarks: function () { return latencyMarks.slice(); },
  };

  // ---- pure DSP mirrors of src/voice/ownerContinuousVoiceFrameHelper.ts ----
  function floatToInt16(value) {
    var c = value > 1 ? 1 : value < -1 ? -1 : value;
    var s = Math.round(c * 32767);
    if (s > 32767) return 32767;
    if (s < -32768) return -32768;
    return s;
  }

  function downsampleTo24kMonoPcm16(input, inputSampleRate) {
    if (!(inputSampleRate > 0) || !input || input.length === 0) {
      return new Int16Array(0);
    }
    if (inputSampleRate === TARGET_SAMPLE_RATE) {
      var pass = new Int16Array(input.length);
      for (var p = 0; p < input.length; p++) pass[p] = floatToInt16(input[p]);
      return pass;
    }
    var ratio = inputSampleRate / TARGET_SAMPLE_RATE;
    var outLen = Math.max(0, Math.floor(input.length / ratio));
    var out = new Int16Array(outLen);
    for (var i = 0; i < outLen; i++) {
      var srcPos = i * ratio;
      var left = Math.floor(srcPos);
      var right = Math.min(left + 1, input.length - 1);
      var frac = srcPos - left;
      out[i] = floatToInt16(input[left] * (1 - frac) + input[right] * frac);
    }
    return out;
  }

  function frameEnergy(frame) {
    if (!frame || frame.length === 0) return 0;
    var sum = 0;
    for (var i = 0; i < frame.length; i++) sum += Math.abs(frame[i]);
    return sum / frame.length;
  }

  function framePeak(frame) {
    if (!frame || frame.length === 0) return 0;
    var peak = 0;
    for (var i = 0; i < frame.length; i++) {
      var a = Math.abs(frame[i]);
      if (a > peak) peak = a;
    }
    return peak;
  }

  // Pure mirror of src/voice/liveMicCaptureIntegrityReport.ts frameChecksum:
  // order-sensitive FNV-1a-style digest of PCM16 amplitudes (no audio payload).
  function frameChecksumPure(frame) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < frame.length; i++) {
      var v = frame[i] | 0;
      h ^= v & 0xff;
      h = Math.imul(h, 16777619) >>> 0;
      h ^= (v >> 8) & 0xff;
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  // Pure mirror of deriveLiveMicCaptureIntegrityReport.
  function deriveCaptureIntegrityReportPure(chunks) {
    var count = chunks.length;
    if (count === 0) {
      return {
        chunkCount: 0, chunksPerSec: null, seqMonotonic: true,
        duplicateFrameSuspect: 0, energy: { min: 0, max: 0, mean: 0 },
        clippingCount: 0, silenceRatio: null, spanMs: null,
      };
    }
    var min = Infinity, max = -Infinity, sum = 0, silent = 0, clip = 0, dup = 0;
    var monotonic = true, prevSeq = null, prevChecksum = null;
    for (var i = 0; i < count; i++) {
      var c = chunks[i];
      var e = c.energy;
      if (e < min) min = e;
      if (e > max) max = e;
      sum += e;
      if (e < CAPTURE_SILENCE_ENERGY_THRESHOLD) silent++;
      var peak = typeof c.peak === "number" ? c.peak : e;
      if (peak >= CAPTURE_CLIPPING_PCM16_THRESHOLD) clip++;
      if (prevSeq !== null && !(c.seq > prevSeq)) monotonic = false;
      if (prevChecksum !== null && c.checksum === prevChecksum && e >= CAPTURE_DUPLICATE_MIN_ENERGY) dup++;
      prevSeq = c.seq;
      prevChecksum = c.checksum;
    }
    var spanMs = count >= 2 ? chunks[count - 1].tMs - chunks[0].tMs : null;
    var perSec = (spanMs !== null && spanMs > 0) ? (count - 1) / (spanMs / 1000) : null;
    return {
      chunkCount: count,
      chunksPerSec: perSec,
      seqMonotonic: monotonic,
      duplicateFrameSuspect: dup,
      energy: { min: min === Infinity ? 0 : min, max: max === -Infinity ? 0 : max, mean: sum / count },
      clippingCount: clip,
      silenceRatio: silent / count,
      spanMs: spanMs,
    };
  }

  // Pure mirror of detectDegenerateText. Flags repeated-char/token runs,
  // mostly-punctuation, and empty finals. Flags are REPORTED, never suppressed.
  function detectDegenerateTextPure(text) {
    var raw = typeof text === "string" ? text : "";
    var trimmed = raw.trim();
    if (trimmed.length === 0) {
      return { repeatedCharRun: false, repeatedTokenRun: false, mostlyPunctuation: false, emptyFinal: true };
    }
    var noSpace = trimmed.replace(/\s+/g, "");
    var repeatedCharRun = /(.)\1{3,}/u.test(noSpace);
    var repeatedTokenRun = /(.{1,3}?)\1{3,}/u.test(noSpace);
    var core = noSpace.replace(/[!-\/:-@\[-`{-~\u3000-\u303f\uff00-\uffef]/g, "");
    var mostlyPunctuation = noSpace.length > 0 && (core.length / noSpace.length) < 0.3;
    return { repeatedCharRun: repeatedCharRun, repeatedTokenRun: repeatedTokenRun, mostlyPunctuation: mostlyPunctuation, emptyFinal: false };
  }

  function int16ToBase64(int16) {
    var bytes = new Uint8Array(int16.buffer, int16.byteOffset, int16.byteLength);
    var binary = "";
    for (var i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return (globalScope && globalScope.btoa ? globalScope.btoa : btoa)(binary);
  }

  // A precomputed silent 20ms frame (480 zero PCM16 samples), used to flush a
  // trailing-silence tail after a push-to-talk release so the server's
  // frame-driven VAD can detect end-of-speech.
  var SILENT_FRAME_BASE64 = null;
  function silentFrameBase64() {
    if (SILENT_FRAME_BASE64 === null) {
      SILENT_FRAME_BASE64 = int16ToBase64(new Int16Array(FRAME_SAMPLES));
    }
    return SILENT_FRAME_BASE64;
  }
  var SILENT_INT16_FRAME_CACHE = null;
  function SILENT_INT16_FRAME() {
    if (SILENT_INT16_FRAME_CACHE === null) {
      SILENT_INT16_FRAME_CACHE = new Int16Array(FRAME_SAMPLES);
    }
    return SILENT_INT16_FRAME_CACHE;
  }
  // 120 frames * 20ms = 2.4s. Must comfortably exceed silenceMsToEnd (~550ms)
  // AND give the async (deferred-final) ASR time to resolve: the server polls
  // the pending final on SUBSEQUENT frames arriving over wall-clock time, so the
  // tail must be PACED (a synchronous burst would be consumed before the ASR
  // promise resolves and the turn would never finalize).
  var PTT_RELEASE_SILENCE_FRAMES = 120;

  // ---- pure mirrors of the active-turn / generation playback guard and the
  //      minimum-content gate (src/voice/ownerContinuousVoiceFrameHelper.ts) ----

  // Pure: decide whether a delayed playback action (carrying the generation it
  // was scheduled under) may set the audio src, and whether it supersedes an
  // older still-playing generation. candidate < active => stale (discard).
  function evaluatePlaybackTurnGuardPure(candidateGeneration, activeGeneration, playingGeneration) {
    if (candidateGeneration < activeGeneration) {
      return { allow: false, reason: "stale_turn_discarded", supersededGeneration: null };
    }
    var superseded = (typeof playingGeneration === "number" && playingGeneration < candidateGeneration)
      ? playingGeneration
      : null;
    return { allow: true, reason: "active_turn_accept", supersededGeneration: superseded };
  }

  // Non-lexical fillers that, ALONE, must not drive a full spoken reply. Kept
  // intentionally tiny so real short commands (在吗/等一下/继续/讲故事) and
  // meaningful single words are never suppressed.
  var MIN_CONTENT_FILLERS = ["嗯", "呃", "唔", "额", "uh", "um", "erm", "hmm", "mm", "mhm"];

  function minContentCore(text) {
    return String(text)
      .replace(/\s+/g, "")
      .replace(/[!-\/:-@\[-`{-~\u3000-\u303f\uff00-\uffef]/g, "");
  }

  // Pure: classify a transcript string as empty / punctuation-only / a single
  // filler (suppress) vs accept. Mirrors evaluateMinContentGate.
  function evaluateMinContentGatePure(rawText) {
    var normalized = (typeof rawText === "string" ? rawText : "").trim();
    var core = minContentCore(normalized);
    if (normalized.length === 0) {
      return { suppress: true, reason: "empty", normalized: normalized, core: core };
    }
    if (core.length === 0) {
      return { suppress: true, reason: "punctuation_only", normalized: normalized, core: core };
    }
    var lower = core.toLowerCase();
    for (var i = 0; i < MIN_CONTENT_FILLERS.length; i++) {
      if (MIN_CONTENT_FILLERS[i].toLowerCase() === lower) {
        return { suppress: true, reason: "filler_only", normalized: normalized, core: core };
      }
    }
    return { suppress: false, reason: "accept", normalized: normalized, core: core };
  }

  // Once a committed post-barge utterance has streamed this many frames without
  // producing a new turn (~30s @ 20ms), the post-barge window auto-closes so
  // `chunksAfterBargeIn` cannot grow unbounded.
  var POST_BARGE_MAX_FRAMES = 1500;

  // ---- module state ----
  var state = {
    capturing: false,
    mode: "push_to_talk", // "push_to_talk" | "continuous"
    pttHeld: false,
    playbackActive: false,
    energyThreshold: DEFAULT_ENERGY_THRESHOLD,
    framesSent: 0,
    framesSuppressed: 0,
    stream: null,
    context: null,
    node: null,
    source: null,
    onFrame: null,
    onBargeIn: null,
    remainder: new Int16Array(0),
    effectiveConstraints: null,
    // live barge-in state (during JOI playback)
    bargeInConsecutive: 0,
    bargeInCommitted: false,
    chunksAfterBargeIn: 0,
    // echo-aware barge-in timing (D): when playback started + when the last
    // barge-in committed, so grace + cooldown can be evaluated. Null = unset.
    playbackStartedAtMs: null,
    lastBargeCommitAtMs: null,
    // Optional explicit playback-period barge-in threshold override. When null,
    // the echo-aware threshold = energyThreshold * PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER.
    playbackBargeInThreshold: null,
    falseBargeSuppressedCount: 0,
    // active voice-turn / generation playback guard state
    activeTurnId: null,
    activeGeneration: 0,
    generationCounter: 0,
    playingGeneration: null,
    playingTurnId: null,
    currentRecord: null,
    currentSegmentRecord: null,
    currentPresenceMicroResponseAudio: null,
    currentPresenceMicroResponseRecord: null,
    pendingPlayback: null,
    playbackArmed: false,
    lastPlaybackFailure: null,
    // ---- Live-Mic PTT Capture-Integrity Baseline (Docs/194) ----
    // When pttBaselineMode is true the session forces push-to-talk and
    // SUPPRESSES playback/barge-in so mic capture is diagnosed in isolation.
    pttBaselineMode: false,
    captureSessionId: null,
    captureChunkSeq: 0,
    captureMetas: [], // ring buffer of {seq,tMs,checksum,energy,peak} (capped)
    captureLastChecksum: null,
    captureDuplicateSuspect: 0,
    captureEnergyMin: Infinity,
    captureEnergyMax: -Infinity,
    captureEnergySum: 0,
    captureSilentCount: 0,
    captureClipCount: 0,
    captureSeqMonotonic: true,
    captureFirstChunkAtMs: null,
    captureLastChunkAtMs: null,
    audioContextSampleRate: null,
    micTrackSampleRate: null,
    // ---- Per-phrase PTT attempt ledger (WP phrase-attempt-recording-fix) ----
    // Each PTT press/release pair forms ONE independent phrase attempt that is
    // appended to phraseAttempts (never overwritten). The exported report's
    // `asr[]` is this ledger, so 5 PTT presses produce 5 entries.
    phraseAttempts: [], // [{phraseAttemptId, expectedPhrase, startedAt, endedAt, chunkFirstSeq, chunkLastSeq, chunkCount, energy, ..., asrText, asrStatus, degenerate, notes}]
    activePhraseAttempt: null, // the attempt currently being spoken (PTT held)
    pendingAsrAttemptId: null, // attempt awaiting its turn_finished text_final
    // A text_final that arrived while an attempt was still ACTIVE (e.g. the
    // server finalized mid-hold, or the release event lagged). Stashed here and
    // applied to that attempt the moment it finalizes — never dropped.
    pendingEarlyFinal: null, // {asrText, at}
    phraseAttemptSeq: 0, // monotonic per-session attempt counter -> phraseAttemptId
    currentExpectedPhrase: "", // staged by the UI before/at PTT press
    currentSubjective: null, // staged subjective verdict (pass/fail) for the next attempt
  };

  // Observable playback records (dev-only). Each carries the per-turn fields the
  // Owner asked to see when "assistantText is complete but only half plays":
  // assistantText / ttsRequestText / audioUri / playbackStartTurnId /
  // playbackEndReason. Exported alongside the event log.
  var playbackRecords = [];
  var segmentPlaybackRecords = [];
  var presenceMicroResponsePlaybackRecords = [];
  var pendingPresenceMicroResponsePlaybackRecords = Object.create(null);
  var pendingSegmentPlaybackRecords = Object.create(null);
  var acceptedSegmentPlaybackRecordKeys = Object.create(null);
  var acceptedSegmentPlaybackAudioUriKeys = Object.create(null);
  var suppressedSegmentPlaybackRecordKeys = Object.create(null);
  var completedSegmentPlaybackRecordKeys = Object.create(null);
  var earlyTtsPlaybackTruthQueue = [];
  var earlyTtsPlaybackTruthRetryTimers = [];
  var EARLY_TTS_PLAYBACK_TRUTH_QUEUE_MAX = 64;
  var EARLY_TTS_PLAYBACK_TRUTH_RETRY_MAX_ATTEMPTS = 8;
  var EARLY_TTS_PLAYBACK_TRUTH_RETRY_INTERVAL_MS = 250;
  // Light transcript ledger derived from existing debug_snapshot / turn_finished.
  var turnTranscripts = [];
  // Dev-only per-turn latency/pause evidence. Metadata and bounded text previews
  // only; no raw audio, PCM, base64, or full partial history.
  var turnDiagnosticsByTurnId = {};
  var ownerVoiceCaptureReadiness = {
    micStartRequestedAt: null,
    captureSessionStartedAt: null,
    micStartedAt: null,
  };
  var TURN_TIMELINE_TEXT_PREVIEW_CHARS = 120;
  var TURN_TIMELINE_PARTIAL_PREVIEW_LIMIT = 8;

  var logs = [];
  function log(event, data) {
    var entry = { t: Date.now(), event: event };
    if (data) entry.data = data;
    logs.push(entry);
    updateDiagnosticsFromLog(entry);
    if (logs.length > 5000) logs.shift();
    return entry;
  }
  function recordDebugEvent(event, data) {
    if (typeof event !== "string" || !event) return null;
    return log(event, data || null);
  }
  function stringOrEmpty(value) {
    return typeof value === "string" ? value : "";
  }

  function firstStringValue() {
    for (var i = 0; i < arguments.length; i++) {
      if (typeof arguments[i] === "string" && arguments[i].trim()) return arguments[i];
    }
    return "";
  }

  function nullableNumber(value) {
    return (typeof value === "number" && isFinite(value)) ? value : null;
  }

  function nullableBoolean(value) {
    return typeof value === "boolean" ? value : null;
  }

  function durationMs(start, end) {
    start = nullableNumber(start);
    end = nullableNumber(end);
    return start !== null && end !== null && isFinite(end - start) ? end - start : null;
  }

  function turnIdOf(turn) {
    return stringOrEmpty(turn && (turn.turnId || turn.id || turn.turn_id));
  }

  function previewText(value) {
    var text = stringOrEmpty(value);
    return text.length > TURN_TIMELINE_TEXT_PREVIEW_CHARS
      ? text.slice(0, TURN_TIMELINE_TEXT_PREVIEW_CHARS)
      : text;
  }

  function normalizeDiagnosticText(value) {
    return stringOrEmpty(value)
      .replace(/\s+/g, "")
      .replace(/[!-\/:-@\[-`{-~　-〿＀-￯]/g, "");
  }

  function detectDuplicatePhrase(value) {
    var text = normalizeDiagnosticText(value);
    if (text.length < 12) return false;
    var maxLen = Math.min(32, Math.floor(text.length / 2));
    for (var size = 6; size <= maxLen; size++) {
      for (var i = 0; i + size <= text.length; i++) {
        var phrase = text.slice(i, i + size);
        if (text.indexOf(phrase, i + size) >= 0) return true;
      }
    }
    return false;
  }

  function timestampFromMessage(msg) {
    return nullableNumber(msg && msg.timestamp) || Date.now();
  }

  function normalizeAsrErrorClass(value) {
    return value === "abort" || value === "timeout" || value === "failed" ? value : null;
  }

  function asrEmptyReasonFromClass(errorClass) {
    if (errorClass === "timeout") return "asr_timeout_empty";
    if (errorClass === "abort") return "asr_abort_empty";
    if (errorClass === "failed") return "asr_failed_empty";
    return "";
  }

  function copyBooleanField(target, source, targetKey, camelKey, snakeKey) {
    if (source && typeof source[camelKey] === "boolean") {
      target[targetKey] = source[camelKey];
      return;
    }
    if (source && typeof source[snakeKey] === "boolean") target[targetKey] = source[snakeKey];
  }

  function applyAsrFailureFieldsToDiagnostic(diag, source) {
    if (!diag || !source || typeof source !== "object") return;
    var errorClass = normalizeAsrErrorClass(source.asrErrorClass || source.asr_error_class);
    if (errorClass) diag.asrErrorClass = errorClass;
    copyBooleanField(diag, source, "asrAttempted", "asrAttempted", "asr_attempted");
    copyBooleanField(diag, source, "asrRequestStarted", "asrRequestStarted", "asr_request_started");
    copyBooleanField(diag, source, "asrRequestCompleted", "asrRequestCompleted", "asr_request_completed");
    copyBooleanField(diag, source, "asrAbortDetected", "asrAbortDetected", "asr_abort_detected");
    copyBooleanField(diag, source, "asrTimeoutDetected", "asrTimeoutDetected", "asr_timeout_detected");
    copyBooleanField(diag, source, "asrEmptyAfterFailure", "asrEmptyAfterFailure", "asr_empty_after_failure");
    var partialCountAtFinal = nullableNumber(source.partialCountAtFinal);
    if (partialCountAtFinal === null) partialCountAtFinal = nullableNumber(source.partial_count_at_final);
    if (partialCountAtFinal !== null) diag.partialCountAtFinal = partialCountAtFinal;
  }

  function minContentReasonForAsrFailure(diag, fallbackReason) {
    var reason = stringOrEmpty(fallbackReason);
    if (reason && reason !== "empty") return reason;
    var asrReason = asrEmptyReasonFromClass(diag && diag.asrErrorClass);
    if (asrReason && diag && diag.asrEmptyAfterFailure === true) return asrReason;
    return reason;
  }

  function ensureTurnDiagnostic(turnId) {
    turnId = stringOrEmpty(turnId);
    if (!turnId) return null;
    if (!turnDiagnosticsByTurnId[turnId]) {
      turnDiagnosticsByTurnId[turnId] = {
        turnId: turnId,
        generation: null,
        partialCount: 0,
        partialSequencePreview: [],
        debugSnapshotCount: 0,
        duplicatePhraseDetected: false,
      };
    }
    return turnDiagnosticsByTurnId[turnId];
  }

  function recordMinContentDiagnostic(turnId, data, observedAt) {
    turnId = stringOrEmpty(turnId);
    if (!turnId) return;
    data = data || {};
    var diag = ensureTurnDiagnostic(turnId);
    if (!diag) return;
    diag.minContentSuppressed = true;
    diag.minContentSuppressedAt = nullableNumber(observedAt);
    if (data.asrTiming) applyAsrTimingToDiagnostic(diag, data.asrTiming);
    applyAsrFailureFieldsToDiagnostic(diag, data);
    diag.minContentSuppressionReason = minContentReasonForAsrFailure(diag, data.reason || data.min_content_reason);
    if (diag.asrEmptyAfterFailure === true && diag.asrErrorClass) diag.asrFailureSuppressedAsEmpty = true;
    var length = nullableNumber(data.length);
    if (length === null) length = nullableNumber(data.normalized_length);
    if (length !== null) diag.minContentLength = length;
    var coreLength = nullableNumber(data.core_length);
    if (coreLength !== null) diag.minContentCoreLength = coreLength;
    var generation = nullableNumber(data.generation);
    if (generation !== null) diag.generation = generation;
  }

  function updateDiagnosticsFromLog(entry) {
    if (!entry || !entry.event) return;
    var data = entry.data || {};
    if (entry.event === "mic_start_request") ownerVoiceCaptureReadiness.micStartRequestedAt = entry.t;
    if (entry.event === "capture_session_start") ownerVoiceCaptureReadiness.captureSessionStartedAt = entry.t;
    if (entry.event === "mic_start") ownerVoiceCaptureReadiness.micStartedAt = entry.t;
    if (entry.event === "min_content_suppressed") {
      recordMinContentDiagnostic(data.turnId || data.turn_id || state.activeTurnId, data, entry.t);
    }
  }

  function selectTranscriptTextInfo(finalText, userText, partialText) {
    finalText = stringOrEmpty(finalText);
    userText = stringOrEmpty(userText);
    partialText = stringOrEmpty(partialText);
    var selected = finalText || userText || partialText;
    var source = finalText ? "final" : (userText ? "user_text_fallback" : (partialText ? "partial_fallback" : "empty"));
    var candidates = [
      { text: userText, source: "user_text_fallback" },
      { text: partialText, source: "partial_fallback" },
    ];
    for (var i = 0; i < candidates.length; i += 1) {
      var candidate = candidates[i];
      if (candidate.text && (!selected || (candidate.text.length > selected.length && candidate.text.indexOf(selected) === 0))) {
        selected = candidate.text;
        source = candidate.source;
      }
    }
    return {
      text: selected,
      source: source,
      changed: selected !== finalText,
      selectedFuller: !!finalText && selected !== finalText && selected.length > finalText.length,
      userTextDiffersFromRawFinal: !!finalText && !!userText && userText !== finalText,
    };
  }

  function playbackInfoForTurn(turnId) {
    if (!turnId) return { generation: null, playbackEndReason: null };
    var rec = null;
    for (var i = playbackRecords.length - 1; i >= 0; i--) {
      if (playbackRecords[i] && playbackRecords[i].turnId === turnId) { rec = playbackRecords[i]; break; }
    }
    if (!rec && state.currentRecord && state.currentRecord.turnId === turnId) rec = state.currentRecord;
    return {
      generation: rec && typeof rec.generation === "number" ? rec.generation : null,
      playbackEndReason: rec && typeof rec.playbackEndReason === "string" ? rec.playbackEndReason : null,
    };
  }

  function preferMoreCompleteTranscriptText(finalText, userText, partialText) {
    return selectTranscriptTextInfo(finalText, userText, partialText).text;
  }

  function recordPartialPreview(diag, partialText, observedAt) {
    if (!diag) return;
    var preview = previewText(partialText);
    if (!preview) return;
    if (diag.lastTranscriptPartialPreview === preview) return;
    if (diag.lastTranscriptPartialPreview) {
      var normalizedLast = normalizeDiagnosticText(diag.lastTranscriptPartialPreview);
      var normalizedPreview = normalizeDiagnosticText(preview);
      if (
        normalizedLast.indexOf(normalizedPreview) === 0 &&
        normalizedPreview.length < normalizedLast.length
      ) {
        return;
      }
    }
    diag.partialCount += 1;
    if (!diag.firstTranscriptPartialPreview) {
      diag.firstTranscriptPartialPreview = preview;
      diag.firstTranscriptPartialAt = nullableNumber(observedAt);
    }
    diag.lastTranscriptPartialPreview = preview;
    diag.lastTranscriptPartialAt = nullableNumber(observedAt);
    diag.partialSequencePreview.push(preview);
    while (diag.partialSequencePreview.length > TURN_TIMELINE_PARTIAL_PREVIEW_LIMIT) {
      diag.partialSequencePreview.shift();
    }
  }

  function applyAsrTimingToDiagnostic(diag, asrTiming) {
    if (!diag || !asrTiming || typeof asrTiming !== "object") return;
    var speechEndedAt = nullableNumber(asrTiming.speechEndedAt);
    if (speechEndedAt !== null) diag.speechEndedAt = speechEndedAt;
    var requestStartedAt = nullableNumber(asrTiming.asrRequestStartedAt);
    if (requestStartedAt !== null) {
      diag.asrRequestStartedAt = requestStartedAt;
      diag.asrRequestStarted = true;
      diag.asrAttempted = true;
    }
    var requestEndedAt = nullableNumber(asrTiming.asrRequestEndedAt);
    if (requestEndedAt !== null) {
      diag.asrRequestEndedAt = requestEndedAt;
      diag.asrRequestCompleted = true;
    }
    var requestDurationMs = nullableNumber(asrTiming.asrRequestDurationMs);
    if (requestDurationMs !== null) diag.asrRequestDurationMs = requestDurationMs;
    var speechEndToRequestStartMs = nullableNumber(asrTiming.speechEndToAsrRequestStartMs);
    if (speechEndToRequestStartMs !== null) diag.speechEndToAsrRequestStartMs = speechEndToRequestStartMs;
    var requestStartToFinalMs = nullableNumber(asrTiming.asrRequestStartToFinalMs);
    if (requestStartToFinalMs !== null) diag.asrRequestStartToFinalMs = requestStartToFinalMs;
    var providerDurationMs = nullableNumber(asrTiming.asrProviderDurationMs);
    if (providerDurationMs !== null) diag.asrProviderDurationMs = providerDurationMs;
    var providerQueuedAt = nullableNumber(asrTiming.asrProviderQueuedAt);
    if (providerQueuedAt !== null) diag.asrProviderQueuedAt = providerQueuedAt;
    var providerStartedAt = nullableNumber(asrTiming.asrProviderStartedAt);
    if (providerStartedAt !== null) diag.asrProviderStartedAt = providerStartedAt;
    var providerEndedAt = nullableNumber(asrTiming.asrProviderEndedAt);
    if (providerEndedAt !== null) diag.asrProviderEndedAt = providerEndedAt;
    var finalReceivedAt = nullableNumber(asrTiming.asrFinalReceivedAt);
    if (finalReceivedAt !== null) diag.asrFinalReceivedAt = finalReceivedAt;
    var transcriptMergedAt = nullableNumber(asrTiming.transcriptFinalMergedAt);
    if (transcriptMergedAt !== null) diag.transcriptFinalMergedAt = transcriptMergedAt;
    var finalMergeDurationMs = nullableNumber(asrTiming.finalMergeDurationMs);
    if (finalMergeDurationMs !== null) diag.finalMergeDurationMs = finalMergeDurationMs;
    var partialCountAtFinal = nullableNumber(asrTiming.partialCountAtFinal);
    if (partialCountAtFinal !== null) diag.partialCountAtFinal = partialCountAtFinal;
    if (typeof asrTiming.asrRequestTimingStatus === "string" && asrTiming.asrRequestTimingStatus) {
      diag.asrRequestTimingStatus = asrTiming.asrRequestTimingStatus;
      if (asrTiming.asrRequestTimingStatus === "observed") {
        diag.asrAttempted = true;
        diag.asrRequestCompleted = true;
      }
    }
    if (typeof asrTiming.asrProviderTimingStatus === "string" && asrTiming.asrProviderTimingStatus) {
      diag.asrProviderTimingStatus = asrTiming.asrProviderTimingStatus;
    }
    if (typeof asrTiming.finalMergeSource === "string" && asrTiming.finalMergeSource) {
      diag.asrFinalMergeSource = asrTiming.finalMergeSource;
    }
    if (typeof asrTiming.finalTextPreview === "string" && asrTiming.finalTextPreview) {
      diag.asrFinalTextPreview = previewText(asrTiming.finalTextPreview);
    }
    applyAsrFailureFieldsToDiagnostic(diag, asrTiming);
    if (diag.asrEmptyAfterFailure === true && diag.asrErrorClass && diag.minContentSuppressed === true) {
      diag.asrFailureSuppressedAsEmpty = true;
      diag.minContentSuppressionReason = minContentReasonForAsrFailure(diag, diag.minContentSuppressionReason || "empty");
    }
  }


  function applyResponseTimingToDiagnostic(diag, responseTiming) {
    if (!diag || !responseTiming || typeof responseTiming !== "object") return;
    diag.responseTimingObserved = true;
    var directNumberFields = [
      "transcriptFinalActionReceivedAt",
      "asrFinalAcceptedAt",
      "assistantTurnDispatchQueuedAt",
      "assistantTurnDispatchStartedAt",
      "runAssistantTurnStartedAt",
      "postAsrHandoffDurationMs",
      "asrFinalToRunAssistantTurnMs",
      "runAssistantTurnToLlmRequestMs",
      "llmRequestStartedAt",
      "llmFirstTokenAt",
      "llmRequestEndedAt",
      "llmRequestDurationMs",
      "llmStartToFirstTokenMs",
      "llmFirstTokenToCompleteMs",
      "llmMaxOutputTokens",
      "llmTimeoutMs",
      "llmUsageInputTokens",
      "llmUsageOutputTokens",
      "llmUsageTotalTokens",
      "llmOutputCharLength",
      "assistantTextReadyAt",
      "assistantTextLength",
      "assistantTextCharLength",
      "ttsRequestTextCharLength",
      "ttsOriginalRequestTextCharLength",
      "ttsSpeechTextCharLength",
      "asrFinalToLlmRequestStartMs",
      "asrFinalToAssistantTextReadyMs",
      "ttsInputCharLength",
      "ttsChunkingStartedAt",
      "ttsChunkingCompletedAt",
      "ttsLongestChunkCharLength",
      "ttsRequestStartedAt",
      "ttsFirstChunkStartedAt",
      "ttsFirstChunkCompletedAt",
      "ttsRequestEndedAt",
      "ttsRequestDurationMs",
      "llmCompleteToTtsRequestStartMs",
      "ttsRequestToFirstChunkMs",
      "ttsRequestToFirstChunkStartMs",
      "ttsRequestToFirstChunkCompleteMs",
      "ttsFirstChunkDurationMs",
      "ttsFirstChunkToCompleteMs",
      "ttsFirstByteAt",
      "ttsFirstChunkAt",
      "ttsFirstPlayableAt",
      "streamResponseCompletedAt",
      "ttsRequestToFirstByteMs",
      "ttsRequestToFirstPlayableMs",
      "playbackUnderrunCount",
      "segmentQueueGapMs",
      "ttsChunkCount",
      "ttsChunkDurationP50Ms",
      "ttsChunkDurationP95Ms",
      "ttsChunkDurationMaxMs",
      "ttsSlowestChunkIndex",
      "ttsSlowestChunkDurationMs",
      "ttsSlowestChunkCharLength",
      "segmentArtifactCount",
      "ttsMergeStartedAt",
      "ttsMergeCompletedAt",
      "ttsMergeDurationMs",
      "ttsArtifactWriteStartedAt",
      "ttsArtifactWriteCompletedAt",
      "ttsArtifactWriteDurationMs",
      "ttsCompletedAt",
      "ttsCompleteToArtifactReadyMs",
      "ttsFirstChunkCompleteToArtifactReadyMs",
      "ttsRequestToArtifactReadyMs",
      "asrFinalToArtifactReadyMs",
      "dominantPostAsrLatencyMs",
      "memoryWriteCount",
      "memoryRetrieveStartedAt",
      "memoryRetrieveCompletedAt",
      "memoryRetrieveDurationMs",
      "memoryRetrievedRecentTurnCount",
      "memoryRetrievedEpisodicCount",
      "memoryRetrievedProfileFactCount",
      "memoryContextCharLength",
      "memoryContextRecentTurnsCount",
      "memoryContextEpisodicRecallsCount",
      "memoryContextProfileFactsCount",
      "providerMemoryContextCharLength",
      "memoryPromptSectionCount",
      "memoryPromptCharLength",
      "memoryPromptMaxChars",
      "firstSpeakableChunkDetectedAt",
      "firstSpeakableChunkVerifiedAt",
      "firstSpeakableChunkTextCharLength",
      "earlyTtsRequestStartedAt",
      "earlyTtsFirstChunkStartedAt",
      "earlyTtsFirstChunkCompletedAt",
      "earlyTtsRequestEndedAt",
      "earlyTtsRequestDurationMs",
      "earlyTtsPlaybackStartedAt",
      "earlyTtsPlaybackEndedAt",
      "earlyTtsPlaybackTruthWaitMs",
      "earlyTtsPlayedTextCharLength",
      "finalTtsPreReconciliationTextCharLength",
      "finalTtsPostReconciliationTextCharLength",
      "earlyTtsPlaybackEndToFinalTtsRequestStartMs",
      "presenceMicroResponseRequestedAt",
      "presenceMicroResponseAssetDurationMs",
      "presenceMicroResponsePlaybackQueuedAt",
      "presenceMicroResponsePlaybackAttemptedAt",
      "presenceMicroResponsePlaybackStartedAt",
      "presenceMicroResponsePlaybackEndedAt",
      "presenceMicroResponseCanceledAt",
      "maxContinuousMonologueSentenceCount",
      "speakableSentenceLengthP95"
    ];
    for (var i = 0; i < directNumberFields.length; i += 1) {
      var key = directNumberFields[i];
      var n = nullableNumber(responseTiming[key]);
      if (n !== null) diag[key] = n;
    }
    var serverArtifactReadyAt = nullableNumber(responseTiming.audioArtifactReadyAt);
    if (serverArtifactReadyAt !== null) diag.serverAudioArtifactReadyAt = serverArtifactReadyAt;
    var stringFields = [
      "llmTimingStatus",
      "llmProvider",
      "llmModel",
      "llmRoute",
      "llmFinishReason",
      "llmStopReason",
      "llmStopSequence",
      "llmUsageStatus",
      "llmOutputTruncationReason",
      "llmToTtsTextChangeReason",
      "memoryWriteStatus",
      "memoryWriteErrorType",
      "memoryRetrieveStatus",
      "memoryRetrieveErrorType",
      "providerMemoryInjectionStatus",
      "providerMemoryInjectionReason",
      "memoryPromptInjectionStatus",
      "memoryPromptInjectionReason",
      "memoryPromptFingerprint",
      "ttsProvider",
      "ttsVoice",
      "ttsFormat",
      "providerMode",
      "ttsProviderMode",
      "chunkFormatClass",
      "cosyVoice3StreamingFallbackReason",
      "cosyVoice3StreamingErrorClass",
      "ttsChunkingStrategy",
      "ttsTimingStatus",
      "dominantTtsLatencyBucket",
      "ttsLatencyWarning",
      "ttsSpeechTextChangedReason",
      "dominantPostAsrLatencyBucket",
      "postAsrLatencyWarning",
      "postAsrTimingCompleteness",
      "postAsrHandoffAttributionStatus",
      "postAsrHandoffAttributionReason",
      "presenceMicroResponseVersion",
      "presenceMicroResponseDecision",
      "presenceMicroResponseDecisionReason",
      "presenceMicroResponseAssetId",
      "presenceMicroResponseAssetHash",
      "presenceMicroResponsePlaybackUri",
      "presenceMicroResponseCancelReason",
      "presenceMicroResponseTruthStatus",
      "presenceMicroResponseNoSelfTriggerStatus",
      "presenceMicroResponseCooldownStatus",
      "presenceMicroResponseRiskGateStatus",
      "presenceMicroResponseLinkedTurnId",
      "presenceMicroResponseMainResponsePolicy",
      "firstSpeakableChunkDecision",
      "firstSpeakableChunkReason",
      "firstSpeakableChunkPolicyVersion",
      "firstSpeakableChunkRejectedClass",
      "firstSpeakableChunkTransformClass",
      "earlyTtsSegmentId",
      "earlyTtsTextClass",
      "earlyTtsSuppressedReason",
      "earlyTtsPlaybackTruthStatus",
      "earlyTtsPlaybackTruthWaitResult",
      "earlyTtsPlaybackTruthKey",
      "earlyTtsReconciliationStatus",
      "finalTtsReconciliationDecision",
      "finalTtsReconciliationReason",
      "finalTtsContinuationHandoffDecision",
      "finalTtsContinuationHandoffReason",
      "finalTtsDuplicateType",
      "finalTtsContinuationMode",
      "finalTtsPrefixRemovalReason",
      "earlyTtsPlayedTextLengthClass",
      "finalTtsRequestTextLengthClass",
      "longFormNarrativeHandoffPolicyStatus",
      "longFormNarrativeHandoffMode",
      "longFormNarrativeHandoffPolicyVersion",
      "longFormNarrativeHandoffShapingMode",
      "longFormNarrativeHandoffShapingReason",
      "longFormNarrativeHandoffOriginalTextHash",
      "longFormNarrativeHandoffProposedEndingKind",
      "longFormNarrativeHandoffProposedAction",
      "longFormNarrativeHandoffCandidateTone",
      "longFormNarrativeHandoffCandidateRisk",
      "longFormNarrativeDebugReviewSource",
      "longFormNarrativeDebugReviewOriginalHash",
      "longFormNarrativeDebugReviewCandidateHash",
      "longFormNarrativeDebugReviewCandidateTextPreview",
      "longFormNarrativeDebugReviewReason",
      "longFormNarrativeDebugReviewAntiRepetitionRisk",
      "longFormNarrativeDebugReviewBlockedReason",
      "longFormNarrativeDebugReviewOwnerDecision"
    ];
    for (var j = 0; j < stringFields.length; j += 1) {
      var skey = stringFields[j];
      if (typeof responseTiming[skey] === "string" && responseTiming[skey]) diag[skey] = responseTiming[skey];
    }
    var booleanFields = [
      "earlyTtsBeforeFinalPayload",
      "earlyTtsServerCompleted",
      "earlyTtsChunkEmitted",
      "earlyTtsPlaybackTruthReceived",
      "earlyTtsPlaybackTruthMatched",
      "earlyTtsPlaybackTruthServerReceived",
      "earlyTtsPlaybackTruthServerMatched",
      "finalTtsPrefixRemovalAllowed",
      "finalTtsContinuationTextGenerated",
      "finalTtsSkippedBecauseEarlyCoveredFullFinal",
      "finalTtsPrefixRemovalApplied",
      "finalTtsPrefixDuplicateRisk",
      "cosyVoice3StreamingVerticalSliceEnabled",
      "cosyVoice3StreamingUrlConfigured",
      "firstPlayableBeforeFullResponse",
      "artifactRouteUsed",
      "cosyVoice3StreamingFallbackUsed",
      "longFormNarrativeHandoffEvalEnabled",
      "longFormNarrativeHandoffShapingEnabled",
      "longFormNarrativeHandoffShapingCandidatePresent",
      "longFormNarrativeHandoffWouldRewrite",
      "longFormNarrativeHandoffRewriteApplied",
      "longFormNarrativeDebugReviewEnabled",
      "longFormNarrativeDebugReviewCandidatePresent",
      "longFormNarrativeDebugReviewPreviewOnly",
      "longFormNarrativeDebugReviewGuardBlocked",
      "longFormNarrativeDebugReviewWouldApply",
      "longFormNarrativeDebugReviewApplied",
      "longFormNarrativeDebugReviewRewriteApplied",
      "longFormNarrativeDebugReviewRewriteApplyEnabled",
      "longFormNarrativeDebugReviewSpeakableRewriteEnabled",
      "longFormNarrativeDebugReviewTtsRewriteEnabled",
      "storyConversationalHandoffPresent",
      "longFormRelationalReentryPresent",
      "endingReturnsToUser",
      "genericAssistantEndingDetected",
      "articleLikeStructureDetected",
      "taskCompletionEndingDetected",
      "ownerUxFeelsLikeReadingRisk",
      "ownerUxFeelsConversationalSignal"
    ];
    for (var b = 0; b < booleanFields.length; b += 1) {
      var bkey = booleanFields[b];
      if (typeof responseTiming[bkey] === "boolean") diag[bkey] = responseTiming[bkey];
    }
    if (Array.isArray(responseTiming.longFormNarrativeHandoffWarnings)) {
      diag.longFormNarrativeHandoffWarnings = responseTiming.longFormNarrativeHandoffWarnings
        .slice(0, 16)
        .filter(function(warning) { return typeof warning === "string" && warning; });
    }
    if (typeof responseTiming.assistantTextPreview === "string" && responseTiming.assistantTextPreview) {
      diag.assistantTextPreview = previewText(responseTiming.assistantTextPreview);
    }
    if (typeof responseTiming.llmOutputPreview === "string" && responseTiming.llmOutputPreview) {
      diag.llmOutputPreview = previewText(responseTiming.llmOutputPreview);
    }
    if (typeof responseTiming.llmOutputEndingPreview === "string" && responseTiming.llmOutputEndingPreview) {
      diag.llmOutputEndingPreview = previewText(responseTiming.llmOutputEndingPreview);
    }
    if (typeof responseTiming.ttsRequestTextPreview === "string" && responseTiming.ttsRequestTextPreview) {
      diag.ttsRequestTextPreview = previewText(responseTiming.ttsRequestTextPreview);
    }
    if (typeof responseTiming.ttsInputPreview === "string" && responseTiming.ttsInputPreview) {
      diag.ttsInputPreview = previewText(responseTiming.ttsInputPreview);
    }
    if (typeof responseTiming.ttsSpeechTextPreview === "string" && responseTiming.ttsSpeechTextPreview) {
      diag.ttsSpeechTextPreview = previewText(responseTiming.ttsSpeechTextPreview);
    }
    if (typeof responseTiming.ttsFirstChunkTextPreview === "string" && responseTiming.ttsFirstChunkTextPreview) {
      diag.ttsFirstChunkTextPreview = previewText(responseTiming.ttsFirstChunkTextPreview);
    }
    if (typeof responseTiming.llmOutputLooksTruncated === "boolean") {
      diag.llmOutputLooksTruncated = responseTiming.llmOutputLooksTruncated;
    }
    if (typeof responseTiming.assistantTextEqualsTtsRequestText === "boolean") {
      diag.assistantTextEqualsTtsRequestText = responseTiming.assistantTextEqualsTtsRequestText;
    }
    if (typeof responseTiming.llmToTtsTextChanged === "boolean") {
      diag.llmToTtsTextChanged = responseTiming.llmToTtsTextChanged;
    }
    if (typeof responseTiming.ttsFirstAudioAvailableDuringSynthesis === "boolean") {
      diag.ttsFirstAudioAvailableDuringSynthesis = responseTiming.ttsFirstAudioAvailableDuringSynthesis;
    }
    if (typeof responseTiming.ttsSpeechNormalizationEnabled === "boolean") {
      diag.ttsSpeechNormalizationEnabled = responseTiming.ttsSpeechNormalizationEnabled;
    }
    if (typeof responseTiming.ttsSpeechNormalizationChanged === "boolean") {
      diag.ttsSpeechNormalizationChanged = responseTiming.ttsSpeechNormalizationChanged;
    }
    if (typeof responseTiming.ttsMarkdownLikeInputDetected === "boolean") {
      diag.ttsMarkdownLikeInputDetected = responseTiming.ttsMarkdownLikeInputDetected;
    }
    if (Array.isArray(responseTiming.ttsSpeechNormalizationRulesApplied)) {
      diag.ttsSpeechNormalizationRulesApplied = responseTiming.ttsSpeechNormalizationRulesApplied.slice(0, 16).map(function (rule) { return stringOrEmpty(rule).slice(0, 80); }).filter(Boolean);
    }
    if (Array.isArray(responseTiming.chunkSizeClasses)) {
      diag.chunkSizeClasses = responseTiming.chunkSizeClasses.slice(0, 16).map(function (item) { return stringOrEmpty(item).slice(0, 40); }).filter(Boolean);
    }
    if (typeof responseTiming.memoryWriteAttempted === "boolean") {
      diag.memoryWriteAttempted = responseTiming.memoryWriteAttempted;
    }
    if (typeof responseTiming.memoryWriteSucceeded === "boolean") {
      diag.memoryWriteSucceeded = responseTiming.memoryWriteSucceeded;
    }
    if (Array.isArray(responseTiming.memoryWriteTypes)) {
      diag.memoryWriteTypes = responseTiming.memoryWriteTypes.slice();
    }
    if (typeof responseTiming.memoryRetrieveAttempted === "boolean") {
      diag.memoryRetrieveAttempted = responseTiming.memoryRetrieveAttempted;
    }
    if (typeof responseTiming.memoryHandoffSummaryPresent === "boolean") {
      diag.memoryHandoffSummaryPresent = responseTiming.memoryHandoffSummaryPresent;
    }
    if (typeof responseTiming.memoryContextBuilt === "boolean") {
      diag.memoryContextBuilt = responseTiming.memoryContextBuilt;
    }
    if (typeof responseTiming.memoryContextHandoffSummaryPresent === "boolean") {
      diag.memoryContextHandoffSummaryPresent = responseTiming.memoryContextHandoffSummaryPresent;
    }
    if (typeof responseTiming.memoryTopPreview === "string") {
      diag.memoryTopPreview = previewText(responseTiming.memoryTopPreview, 80);
    }
    if (typeof responseTiming.providerReceivedMemoryContext === "boolean") {
      diag.providerReceivedMemoryContext = responseTiming.providerReceivedMemoryContext;
    }
    if (typeof responseTiming.providerMemoryContextUsedInPrompt === "boolean") {
      diag.providerMemoryContextUsedInPrompt = responseTiming.providerMemoryContextUsedInPrompt;
    }
    if (typeof responseTiming.memoryPromptInjectionEnabled === "boolean") {
      diag.memoryPromptInjectionEnabled = responseTiming.memoryPromptInjectionEnabled;
    }
    if (typeof responseTiming.memoryContextProvided === "boolean") {
      diag.memoryContextProvided = responseTiming.memoryContextProvided;
    }
    if (typeof responseTiming.memoryPromptTruncated === "boolean") {
      diag.memoryPromptTruncated = responseTiming.memoryPromptTruncated;
    }
    var memoryPromptSourceCounts = cloneMemoryPromptSourceCounts(responseTiming.memoryPromptSourceCounts);
    if (memoryPromptSourceCounts) diag.memoryPromptSourceCounts = memoryPromptSourceCounts;
    var chunkSummary = cloneTimingSummary(responseTiming.ttsChunkDurationsMs);
    if (chunkSummary) diag.ttsChunkDurationsMs = chunkSummary;
    var chunkCharLengths = cloneNumberArray(responseTiming.ttsChunkCharLengths, 16);
    if (chunkCharLengths.length) diag.ttsChunkCharLengths = chunkCharLengths;
  }

  function updateTurnDiagnosticFromFields(turnId, fields, observedAt, opts) {
    var diag = ensureTurnDiagnostic(turnId);
    if (!diag) return null;
    fields = fields || {};
    opts = opts || {};
    applyAsrTimingToDiagnostic(diag, fields.asrTiming);
    applyResponseTimingToDiagnostic(diag, fields.responseTiming);
    var generation = nullableNumber(fields.generation);
    if (generation !== null) diag.generation = generation;
    var startedAt = nullableNumber(fields.startedAt);
    if (startedAt !== null) diag.turnStartedAt = startedAt;
    var finishedAt = nullableNumber(fields.finishedAt);
    if (finishedAt !== null) diag.turnFinishedAt = finishedAt;
    if (fields.status) diag.turnStatus = stringOrEmpty(fields.status);
    var partialText = stringOrEmpty(fields.partialText);
    if (partialText) recordPartialPreview(diag, partialText, observedAt);
    var finalText = stringOrEmpty(fields.finalText);
    var userText = stringOrEmpty(fields.userText);
    var merge = selectTranscriptTextInfo(finalText, userText, partialText);
    if (opts.finalObserved || finalText || userText) {
      diag.transcriptFinalAt = nullableNumber(observedAt);
      diag.finalTextPreview = previewText(merge.text);
      diag.finalMergeSource = merge.source;
      diag.finalMergeChangedText = merge.changed;
      diag.exportSelectedFullerText = merge.selectedFuller;
      diag.userTextDiffersFromRawFinal = merge.userTextDiffersFromRawFinal;
      diag.duplicatePhraseDetected = detectDuplicatePhrase(merge.text || userText || partialText);
    }
    return diag;
  }

  function updateTurnDiagnosticFromTurn(turn, observedAt) {
    turn = turn || {};
    var transcript = turn.transcript || {};
    return updateTurnDiagnosticFromFields(turnIdOf(turn), {
      generation: nullableNumber(turn.generation) !== null ? turn.generation : turn.voiceGeneration,
      startedAt: turn.startedAt !== undefined ? turn.startedAt : turn.started_at,
      finishedAt: turn.finishedAt !== undefined ? turn.finishedAt : turn.finished_at,
      userText: turn.userText,
      finalText: transcript.text_final,
      partialText: transcript.text_partial,
      asrTiming: transcript.asrTiming,
      responseTiming: transcript.responseTiming,
      status: turn.status || turn.state,
    }, observedAt, { finalObserved: !!(transcript.text_final || turn.userText || turn.finishedAt || turn.finished_at) });
  }

  function updateTurnDiagnosticFromTurnFinishedMessage(msg) {
    msg = msg || {};
    var payload = msg.payload || {};
    var transcript = payload.transcript || {};
    var turnId = stringOrEmpty(payload.turnId || payload.turn_id || msg.turnId || msg.turn_id);
    var playback = playbackInfoForTurn(turnId);
    return updateTurnDiagnosticFromFields(turnId, {
      generation: playback.generation,
      startedAt: payload.startedAt !== undefined ? payload.startedAt : payload.started_at,
      finishedAt: payload.finishedAt !== undefined ? payload.finishedAt : payload.finished_at,
      userText: payload.userText,
      finalText: transcript.text_final,
      partialText: transcript.text_partial,
      asrTiming: transcript.asrTiming,
      responseTiming: transcript.responseTiming,
      status: payload.status || "completed",
    }, timestampFromMessage(msg), { finalObserved: true });
  }

  function updateTurnDiagnosticFromEventMessage(msg) {
    msg = msg || {};
    var payload = msg.payload || {};
    var eventName = stringOrEmpty(payload.event_name || payload.eventName);
    var turnId = stringOrEmpty(payload.turn_id || payload.turnId || msg.turnId || msg.turn_id);
    var diag = ensureTurnDiagnostic(turnId);
    if (!diag) return null;
    var eventAt = nullableNumber(payload.timestamp_ms) || nullableNumber(payload.clock_ms) || timestampFromMessage(msg);
    if (eventName === "presence_micro_action" && payload.payload && payload.payload.kind === "presence_micro_response_playback_request") {
      var presencePlaybackInfo = Object.assign({}, payload.payload, { turnId: turnId || payload.payload.linkedTurnId });
      recordPresenceMicroResponsePlaybackRequest(presencePlaybackInfo);
      playPresenceMicroResponseAudio(presencePlaybackInfo, globalScope);
    }
    if (eventName === "speech_started") diag.speechStartedAt = eventAt;
    if (eventName === "speech_ended") diag.speechEndedAt = eventAt;
    if (eventName === "short_pause") diag.shortPauseCount = (diag.shortPauseCount || 0) + 1;
    if (eventName === "long_pause") diag.longPauseCount = (diag.longPauseCount || 0) + 1;
    return diag;
  }

  function transcriptEntryFromTurn(turn) {
    turn = turn || {};
    var transcript = turn.transcript || {};
    var response = turn.responsePayload || {};
    var turnId = turnIdOf(turn);
    var playback = playbackInfoForTurn(turnId);
    var generation = nullableNumber(turn.generation);
    var userText = stringOrEmpty(turn.userText);
    var transcriptTextPartial = stringOrEmpty(transcript.text_partial);
    if (generation === null) generation = nullableNumber(turn.voiceGeneration);
    if (generation === null) generation = playback.generation;
    return {
      turnId: turnId,
      generation: generation,
      startedAt: nullableNumber(turn.startedAt !== undefined ? turn.startedAt : turn.started_at),
      finishedAt: nullableNumber(turn.finishedAt !== undefined ? turn.finishedAt : turn.finished_at),
      userText: userText,
      transcriptTextFinal: preferMoreCompleteTranscriptText(transcript.text_final, userText, transcriptTextPartial),
      transcriptTextPartial: transcriptTextPartial,
      assistantText: firstStringValue(
        turn.assistantText,
        turn.ttsRequestText,
        response.text,
        response.content,
        response.answer,
        response.message,
        response.final_text,
        response.speech_text
      ),
      playbackEndReason: stringOrEmpty(turn.playbackEndReason) || playback.playbackEndReason,
      status: stringOrEmpty(turn.status || turn.state),
    };
  }

  function transcriptEntryFromTurnFinishedMessage(msg) {
    msg = msg || {};
    var payload = msg.payload || {};
    var transcript = payload.transcript || {};
    var turnId = stringOrEmpty(payload.turnId || payload.turn_id || msg.turnId || msg.turn_id);
    var playback = playbackInfoForTurn(turnId);
    var userText = stringOrEmpty(payload.userText) || stringOrEmpty(transcript.text_final) || stringOrEmpty(transcript.text_partial);
    var transcriptTextPartial = stringOrEmpty(transcript.text_partial);
    return {
      turnId: turnId,
      generation: playback.generation,
      startedAt: nullableNumber(payload.startedAt !== undefined ? payload.startedAt : payload.started_at),
      finishedAt: nullableNumber(payload.finishedAt !== undefined ? payload.finishedAt : payload.finished_at),
      userText: userText,
      transcriptTextFinal: preferMoreCompleteTranscriptText(transcript.text_final, userText, transcriptTextPartial),
      transcriptTextPartial: transcriptTextPartial,
      assistantText: stringOrEmpty(payload.assistantText),
      playbackEndReason: playback.playbackEndReason,
      status: stringOrEmpty(payload.status || "completed"),
    };
  }

  function mergeTurnTranscriptEntry(previous, next) {
    if (!previous) return next;
    if (!next) return previous;
    var nextLooksLikeLightSummary = !next.assistantText && !!previous.assistantText;
    return {
      turnId: next.turnId || previous.turnId,
      generation: next.generation !== null ? next.generation : previous.generation,
      startedAt: next.startedAt !== null ? next.startedAt : previous.startedAt,
      finishedAt: next.finishedAt !== null ? next.finishedAt : previous.finishedAt,
      userText: nextLooksLikeLightSummary ? (previous.userText || next.userText) : (next.userText || previous.userText),
      transcriptTextFinal: nextLooksLikeLightSummary
        ? preferMoreCompleteTranscriptText(previous.transcriptTextFinal, previous.userText, next.transcriptTextPartial || previous.transcriptTextPartial || next.transcriptTextFinal)
        : preferMoreCompleteTranscriptText(next.transcriptTextFinal || previous.transcriptTextFinal, next.userText || previous.userText, next.transcriptTextPartial || previous.transcriptTextPartial),
      transcriptTextPartial: nextLooksLikeLightSummary
        ? (next.transcriptTextPartial || previous.transcriptTextPartial)
        : (next.transcriptTextPartial || previous.transcriptTextPartial),
      assistantText: next.assistantText || previous.assistantText,
      playbackEndReason: next.playbackEndReason || previous.playbackEndReason,
      status: next.status || previous.status,
    };
  }

  function upsertTurnTranscript(entry) {
    if (!entry || !entry.turnId) return null;
    for (var i = turnTranscripts.length - 1; i >= 0; i--) {
      if (turnTranscripts[i] && turnTranscripts[i].turnId === entry.turnId) {
        turnTranscripts[i] = mergeTurnTranscriptEntry(turnTranscripts[i], entry);
        return turnTranscripts[i];
      }
    }
    turnTranscripts.push(entry);
    if (turnTranscripts.length > 1000) turnTranscripts.shift();
    return entry;
  }

  function updateTurnTranscriptsFromSnapshot(msg) {
    var turns = msg && msg.payload && msg.payload.session && Array.isArray(msg.payload.session.turns)
      ? msg.payload.session.turns
      : null;
    if (!turns) return { updated: false, count: turnTranscripts.length };
    var observedAt = timestampFromMessage(msg);
    for (var i = 0; i < turns.length; i += 1) {
      var turn = turns[i];
      var diag = updateTurnDiagnosticFromTurn(turn, observedAt);
      if (diag) diag.debugSnapshotCount = (diag.debugSnapshotCount || 0) + 1;
      var entry = transcriptEntryFromTurn(turn);
      if (entry && entry.turnId) upsertTurnTranscript(entry);
    }
    return { updated: true, count: turnTranscripts.length };
  }

  function getTurnTranscripts() {
    return turnTranscripts.map(function (entry) {
      var copy = Object.assign({}, entry);
      var playback = playbackInfoForTurn(copy.turnId);
      if (copy.generation === null && playback.generation !== null) copy.generation = playback.generation;
      if (!copy.playbackEndReason && playback.playbackEndReason) copy.playbackEndReason = playback.playbackEndReason;
      return copy;
    });
  }

  function exportLog() {
    return JSON.stringify({
      version: VERSION,
      logs: logs,
      playbackRecords: playbackRecords.slice(),
      segmentPlaybackRecords: allSegmentPlaybackRecords(),
      presenceMicroResponsePlaybackRecords: allPresenceMicroResponsePlaybackRecords(),
      turnTranscripts: getTurnTranscripts(),
    }, null, 2);
  }
  function exportTranscriptLog() {
    return JSON.stringify({
      version: VERSION,
      exportedAt: Date.now(),
      turnTranscripts: getTurnTranscripts(),
    }, null, 2);
  }
  function clearLog() {
    logs.length = 0;
    playbackRecords.length = 0;
    segmentPlaybackRecords.length = 0;
    presenceMicroResponsePlaybackRecords.length = 0;
    pendingPresenceMicroResponsePlaybackRecords = Object.create(null);
    pendingSegmentPlaybackRecords = Object.create(null);
    acceptedSegmentPlaybackRecordKeys = Object.create(null);
    acceptedSegmentPlaybackAudioUriKeys = Object.create(null);
    suppressedSegmentPlaybackRecordKeys = Object.create(null);
    completedSegmentPlaybackRecordKeys = Object.create(null);
    earlyTtsPlaybackTruthQueue = [];
    clearEarlyTtsPlaybackTruthRetryTimers();
    turnTranscripts.length = 0;
    turnDiagnosticsByTurnId = {};
    state.currentRecord = null;
    state.currentSegmentRecord = null;
    state.pendingPlayback = null;
    state.lastPlaybackFailure = null;
    state.playingGeneration = null;
    state.playingTurnId = null;
  }

  function setMode(mode) {
    if (mode === "push_to_talk" || mode === "continuous") {
      state.mode = mode;
      log("mode_changed", { mode: mode });
    }
    return state.mode;
  }
  var releaseFlushTimer = null;
  // Bounded wait timer: started when a phrase attempt is finalized, cleared when
  // the matching text_final resolves it; on fire it marks the attempt timeout.
  var asrAttemptTimeoutTimer = null;
  function flushReleaseSilence() {
    if (typeof state.onFrame !== "function") return 0;
    var setI = (globalScope && typeof globalScope.setInterval === "function")
      ? globalScope.setInterval.bind(globalScope)
      : (typeof setInterval === "function" ? setInterval : null);
    var clearI = (globalScope && typeof globalScope.clearInterval === "function")
      ? globalScope.clearInterval.bind(globalScope)
      : (typeof clearInterval === "function" ? clearInterval : null);
    // No timer facility (headless test sandbox): skip the tail. The phrase
    // attempt is finalized at release, not here, so nothing is lost.
    if (!setI || !clearI) {
      log("ptt_release_silence_flush_skipped", { reason: "no_timer" });
      return 0;
    }
    if (releaseFlushTimer) { clearI(releaseFlushTimer); releaseFlushTimer = null; }
    var b64 = silentFrameBase64();
    var remaining = PTT_RELEASE_SILENCE_FRAMES;
    log("ptt_release_silence_flush_start", { frames: remaining });
    // Pace the silence tail at real-time frame cadence so the server's async
    // deferred-final ASR is polled on subsequent frames and the turn finalizes.
    releaseFlushTimer = setI(function tick() {
      if (!state.capturing || state.pttHeld || remaining <= 0) {
        clearI(releaseFlushTimer);
        releaseFlushTimer = null;
        return;
      }
      state.onFrame({
        pcm16Base64: b64,
        sampleRate: TARGET_SAMPLE_RATE,
        channels: 1,
        frameMs: FRAME_MS,
      });
      state.framesSent++;
      // The paced silence tail is also a chunk sent into ASR; record it so the
      // capture report's silence ratio reflects the real uplink.
      recordCaptureChunk(SILENT_INT16_FRAME(), 0, latencyNowMs());
      remaining--;
    }, FRAME_MS);
    return PTT_RELEASE_SILENCE_FRAMES;
  }
  function setPttHeld(held) {
    var prev = state.pttHeld;
    state.pttHeld = !!held;
    // PTT press (not held -> held): begin a fresh phrase attempt so every press
    // is recorded as its own entry. Only in baseline mode with a live capture
    // session; otherwise this is a no-op for the realtime/continuous flows.
    if (!prev && state.pttHeld && state.pttBaselineMode && state.captureSessionId) {
      beginPhraseAttempt();
    }
    // On a genuine release (held -> not held): finalize the phrase attempt AT
    // THE RELEASE itself — the spoken window ends here. Finalizing on the
    // silence-tail drain (previous design) was fragile: when the browser
    // throttles setInterval (background/unfocused tab) the 2.4s tail can take
    // many seconds, the attempt stays active long past release, the server's
    // text_final arrives with no pending attempt and is dropped, and the
    // attempt is only force-finalized by the NEXT press (observed live as
    // endedAt == next startedAt + timeout rows). Finalizing here arms the
    // pending-ASR window immediately, well before the server final (~3-6s).
    if (prev && !state.pttHeld) {
      finalizeActivePhraseAttempt();
      // Then flush the paced silence tail purely as server-VAD food so the
      // frame-driven endpoint reaches silenceMsToEnd and the turn finalizes.
      if (state.capturing && state.mode === "push_to_talk") {
        flushReleaseSilence();
      }
    }
    return state.pttHeld;
  }
  function setEnergyThreshold(value) {
    if (typeof value === "number" && value >= 0) state.energyThreshold = value;
    return state.energyThreshold;
  }
  function setOnBargeIn(fn) {
    state.onBargeIn = typeof fn === "function" ? fn : null;
    return state.onBargeIn;
  }
  // Pure mirror of src/voice/ownerContinuousVoiceFrameHelper.ts evaluateLiveBargeIn.
  function evaluateLiveBargeIn(playbackActive, energy, threshold, consecutiveAbove, required) {
    var req = typeof required === "number" ? required : BARGE_IN_REQUIRED_FRAMES;
    if (!playbackActive) return { state: "idle", consecutiveAbove: 0, commit: false };
    var above = energy >= threshold;
    if (!above) return { state: "suppressed", consecutiveAbove: 0, commit: false };
    var next = consecutiveAbove + 1;
    if (next >= req) return { state: "commit", consecutiveAbove: next, commit: true };
    return { state: "candidate", consecutiveAbove: next, commit: false };
  }
  // Pure mirror of src/voice/ownerContinuousVoiceFrameHelper.ts
  // evaluateEchoAwareBargeIn (D). The caller passes elapsed-time deltas; this
  // function reads no clock. See the TS source for the four-guard rationale.
  function evaluateEchoAwareBargeInPure(opts) {
    var graceMs = typeof opts.graceMs === "number" ? opts.graceMs : PLAYBACK_BARGE_IN_GRACE_MS;
    var cooldownMs = typeof opts.cooldownMs === "number" ? opts.cooldownMs : BARGE_IN_COOLDOWN_MS;
    var framesToCommit = typeof opts.framesToCommit === "number" ? opts.framesToCommit : PLAYBACK_BARGE_IN_FRAMES_TO_COMMIT;
    var multiplier = typeof opts.energyMultiplier === "number" ? opts.energyMultiplier : PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER;
    var effectiveThreshold = (typeof opts.playbackThresholdOverride === "number" && opts.playbackThresholdOverride > 0)
      ? opts.playbackThresholdOverride
      : opts.baseThreshold * multiplier;
    if (!opts.playbackActive) {
      return { state: "idle", commit: false, consecutiveAbove: 0, effectiveThreshold: effectiveThreshold, reason: "playback_inactive", suppressedFalseBarge: false };
    }
    var aboveBase = opts.energy >= opts.baseThreshold;
    if (typeof opts.msSincePlaybackStart === "number" && opts.msSincePlaybackStart < graceMs) {
      return { state: "grace", commit: false, consecutiveAbove: 0, effectiveThreshold: effectiveThreshold, reason: "grace_period", suppressedFalseBarge: aboveBase };
    }
    if (typeof opts.msSinceLastCommit === "number" && opts.msSinceLastCommit < cooldownMs) {
      return { state: "cooldown", commit: false, consecutiveAbove: 0, effectiveThreshold: effectiveThreshold, reason: "cooldown", suppressedFalseBarge: aboveBase };
    }
    if (opts.energy < effectiveThreshold) {
      return { state: "below_playback_threshold", commit: false, consecutiveAbove: 0, effectiveThreshold: effectiveThreshold, reason: "below_playback_threshold", suppressedFalseBarge: aboveBase };
    }
    var next = opts.consecutiveAbove + 1;
    if (next >= framesToCommit) {
      return { state: "commit", commit: true, consecutiveAbove: next, effectiveThreshold: effectiveThreshold, reason: "commit", suppressedFalseBarge: false };
    }
    return { state: "candidate", commit: false, consecutiveAbove: next, effectiveThreshold: effectiveThreshold, reason: "accumulating", suppressedFalseBarge: false };
  }
  function setPlaybackBargeInThreshold(value) {
    state.playbackBargeInThreshold = (typeof value === "number" && value > 0) ? value : null;
    return state.playbackBargeInThreshold;
  }
  function setPlaybackActive(active, nowMsOverride) {
    // PTT baseline mode isolates mic capture: JOI playback (and therefore
    // playback-period barge-in) is suppressed so the capture path can be
    // diagnosed without echo. A request to go active is logged and ignored.
    if (state.pttBaselineMode && active) {
      if (state.playbackActive) state.playbackActive = false;
      log("playback_suppressed_baseline", null);
      return false;
    }
    var was = state.playbackActive;
    state.playbackActive = !!active;
    // Entering playback ARMS live barge-in: capture stays alive; the no-self-
    // trigger guard only suppresses silence/bleed, never sustained Owner speech.
    if (state.playbackActive && !was) {
      state.bargeInConsecutive = 0;
      state.bargeInCommitted = false;
      state.chunksAfterBargeIn = 0;
      // Start the grace clock + clear any prior commit time so the echo-aware
      // guard suppresses onset bleed for PLAYBACK_BARGE_IN_GRACE_MS.
      state.playbackStartedAtMs = (typeof nowMsOverride === "number") ? nowMsOverride : latencyNowMs();
      state.lastBargeCommitAtMs = null;
      log("playback_active", null);
      // Detection window opens with playback (capture is already running in a
      // real session); never mutes the mic — only suppresses silence/bleed.
      log("barge_in_armed", { capturing: state.capturing });
    }
    if (!state.playbackActive && was) {
      state.bargeInConsecutive = 0;
      state.playbackStartedAtMs = null;
    }
    return state.playbackActive;
  }
  function isCapturing() {
    return state.capturing;
  }

  // ---- active voice-turn / generation playback guard (DEC-128/130) ----

  /**
   * Register the latest active voice turn. Bumps the monotonic generation so a
   * delayed OLDER turn's playback/UI update can be discarded as stale. Also
   * closes any open post-barge window (the post-barge utterance produced a
   * turn), so chunksAfterBargeIn stops growing.
   */
  function registerVoiceTurn(turnId) {
    state.generationCounter += 1;
    state.activeGeneration = state.generationCounter;
    state.activeTurnId = (typeof turnId === "string" && turnId) ? turnId : null;
    if (state.bargeInCommitted || state.chunksAfterBargeIn > 0) {
      state.bargeInCommitted = false;
      state.chunksAfterBargeIn = 0;
      log("post_barge_window_closed", { reason: "turn_registered" });
    }
    log("active_voice_turn_set", { turnId: state.activeTurnId, generation: state.activeGeneration });
    log("active_generation_set", { generation: state.activeGeneration });
    return { turnId: state.activeTurnId, generation: state.activeGeneration };
  }

  /** Module-level guard using current active + playing generations. */
  function evaluatePlaybackTurnGuard(candidateGeneration) {
    return evaluatePlaybackTurnGuardPure(
      candidateGeneration,
      state.activeGeneration,
      state.playingGeneration,
    );
  }

  /**
   * Record (and log) that a delayed OLD-turn artifact was discarded by the
   * active-turn guard before it could set src / autoplay. Never touches audio.
   */
  function recordPlaybackStale(info) {
    var turnId = info && info.turnId ? info.turnId : null;
    var generation = info && typeof info.generation === "number" ? info.generation : null;
    log("stale_turn_discarded", { turnId: turnId, generation: generation, activeGeneration: state.activeGeneration });
    log("playback_stop", { reason: "stale_turn_discarded" });
    var rec = {
      turnId: turnId,
      generation: generation,
      audioUri: info && info.audioUri ? info.audioUri : null,
      assistantText: info && typeof info.assistantText === "string" ? info.assistantText : "",
      ttsRequestText: info && typeof info.ttsRequestText === "string" ? info.ttsRequestText : "",
      playbackStartTurnId: null,
      playbackEndReason: "stale_turn_discarded",
      played: false,
      at: Date.now(),
    };
    playbackRecords.push(rec);
    if (playbackRecords.length > 500) playbackRecords.shift();
    return { discarded: true };
  }

  function playbackInfoFrom(info) {
    var base = state.pendingPlayback || {};
    info = info || {};
    return {
      turnId: info.turnId || base.turnId || state.activeTurnId || null,
      generation: typeof info.generation === "number"
        ? info.generation
        : (typeof base.generation === "number" ? base.generation : state.activeGeneration),
      audioUri: info.audioUri || base.audioUri || null,
      assistantText: typeof info.assistantText === "string" ? info.assistantText : (typeof base.assistantText === "string" ? base.assistantText : ""),
      ttsRequestText: typeof info.ttsRequestText === "string" ? info.ttsRequestText : (typeof base.ttsRequestText === "string" ? base.ttsRequestText : ""),
    };
  }

  function armPlayback(info) {
    var source = info && typeof info.source === "string" ? info.source : "owner_gesture";
    if (!state.playbackArmed) {
      log("playback_armed", { source: source });
    }
    state.playbackArmed = true;
    return { armed: true, source: source };
  }

  function isPlaybackArmed() {
    return state.playbackArmed === true;
  }

  function recordPlaybackReady(info) {
    var rec = playbackInfoFrom(info);
    rec.played = false;
    rec.playbackStartTurnId = null;
    rec.playbackEndReason = null;
    rec.artifactReadyAt = Date.now();
    state.pendingPlayback = rec;
    state.lastPlaybackFailure = null;
    var diag = ensureTurnDiagnostic(rec.turnId);
    if (diag) {
      diag.generation = rec.generation;
      diag.audioArtifactReadyAt = rec.artifactReadyAt;
    }
    log("audio_artifact_ready", {
      turnId: rec.turnId,
      generation: rec.generation,
      audioUri: rec.audioUri,
      assistantTextLength: rec.assistantText.length,
    });
    return Object.assign({}, rec);
  }

  function recordPlaybackArtifactMissing(info) {
    var rec = playbackInfoFrom(info);
    var reason = info && typeof info.reason === "string" ? info.reason : "artifact_route_missing";
    state.pendingPlayback = null;
    state.lastPlaybackFailure = { reason: reason, turnId: rec.turnId, generation: rec.generation, at: Date.now() };
    log("audio_artifact_missing", {
      turnId: rec.turnId,
      generation: rec.generation,
      reason: reason,
      assistantTextLength: rec.assistantText.length,
    });
    return { missing: true, reason: reason, turnId: rec.turnId, generation: rec.generation };
  }

  function recordPlaybackArtifactNotExpected(info) {
    var rec = playbackInfoFrom(info);
    var reason = info && typeof info.reason === "string" ? info.reason : "artifact_not_expected";
    state.pendingPlayback = null;
    state.lastPlaybackFailure = {
      reason: reason,
      turnId: rec.turnId,
      generation: rec.generation,
      at: Date.now(),
      notExpected: true,
    };
    log("audio_artifact_not_expected", {
      turnId: rec.turnId,
      generation: rec.generation,
      reason: reason,
      assistantTextLength: rec.assistantText.length,
    });
    return { notExpected: true, reason: reason, turnId: rec.turnId, generation: rec.generation };
  }

  function recordPlaybackRejected(reason, info) {
    var rec = playbackInfoFrom(info);
    var rejectReason = reason || "play_rejected";
    var rejectionMessage = info && typeof info.rejectionMessage === "string" ? info.rejectionMessage : "";
    rec.played = false;
    rec.playbackStartTurnId = null;
    rec.playbackEndReason = "autoplay_rejected";
    rec.rejectReason = rejectReason;
    if (rejectionMessage) rec.rejectionMessage = rejectionMessage;
    rec.rejectedAt = Date.now();
    playbackRecords.push(rec);
    if (playbackRecords.length > 500) playbackRecords.shift();
    state.pendingPlayback = null;
    state.lastPlaybackFailure = { reason: rejectReason, message: rejectionMessage, turnId: rec.turnId, generation: rec.generation, at: rec.rejectedAt };
    log("playback_autoplay_rejected", { turnId: rec.turnId, generation: rec.generation, reason: rejectReason, message: rejectionMessage });
    log("playback_stop", { reason: "autoplay_rejected" });
    return { played: false, reason: rejectReason };
  }

  function attemptAutoplay(audio, info, win) {
    if (!isEnabled(win || globalScope)) {
      log("playback_autoplay_blocked", { reason: "flag_off" });
      return Promise.resolve({ played: false, reason: "flag_off" });
    }
    if (!isPlaybackArmed()) {
      log("playback_autoplay_blocked", { reason: "not_armed" });
      return Promise.resolve({ played: false, reason: "not_armed" });
    }
    if (!audio || typeof audio.play !== "function") {
      return Promise.resolve(recordPlaybackRejected("no_audio_element", info));
    }
    var rec = playbackInfoFrom(info);
    var attemptDiag = ensureTurnDiagnostic(rec.turnId);
    if (attemptDiag) {
      attemptDiag.generation = rec.generation;
      attemptDiag.playbackAutoplayAttemptAt = Date.now();
    }
    log("playback_autoplay_attempt", { turnId: rec.turnId, generation: rec.generation, audioUri: rec.audioUri });
    try {
      var maybePromise = audio.play();
      return Promise.resolve(maybePromise).then(function () {
        recordPlaybackStart(rec);
        return { played: true, reason: "autoplayed" };
      }).catch(function (err) {
        return recordPlaybackRejected("play_rejected", Object.assign({}, rec, {
          rejectionMessage: String(err && err.message ? err.message : err),
        }));
      });
    } catch (err) {
      return Promise.resolve(recordPlaybackRejected("play_rejected", Object.assign({}, rec, {
        rejectionMessage: String(err && err.message ? err.message : err),
      })));
    }
  }

  /**
   * Record (and log) the start of playback for the active turn. Captures the
   * observable fields (assistantText / ttsRequestText / audioUri /
   * playbackStartTurnId) so a "complete text, half-played audio" symptom is
   * inspectable.
   */
  function recordPlaybackStart(info) {
    info = playbackInfoFrom(info);
    var generation = typeof info.generation === "number" ? info.generation : state.activeGeneration;
    var turnId = info.turnId || state.activeTurnId;
    state.playingGeneration = generation;
    state.playingTurnId = turnId;
    state.pendingPlayback = null;
    state.lastPlaybackFailure = null;
    state.currentRecord = {
      turnId: turnId,
      generation: generation,
      audioUri: info.audioUri || null,
      assistantText: typeof info.assistantText === "string" ? info.assistantText : "",
      ttsRequestText: typeof info.ttsRequestText === "string" ? info.ttsRequestText : "",
      playbackStartTurnId: turnId,
      playbackEndReason: null,
      played: true,
      startedAt: Date.now(),
    };
    var startDiag = ensureTurnDiagnostic(turnId);
    if (startDiag) {
      startDiag.generation = generation;
      startDiag.playbackStartedAt = state.currentRecord.startedAt;
    }
    log("playback_record_start", {
      turnId: turnId,
      generation: generation,
      audioUri: state.currentRecord.audioUri,
      assistantTextLength: state.currentRecord.assistantText.length,
    });
    return { turnId: turnId, generation: generation };
  }

  /**
   * Record (and log) the END of the current playback with an explicit reason.
   * Idempotent: only the FIRST terminator for a given playback is recorded, so
   * a barge-in stop followed by the browser `pause` event records once. `reason`
   * is one of "natural" | "owner_live_barge_in" | "newer_turn_superseded".
   */
  function recordPlaybackEnd(reason) {
    if (state.playingGeneration === null) return { recorded: false };
    var endReason = reason === "natural" ? "playback_end_natural" : reason;
    if (reason === "natural") {
      log("playback_end_natural", { turnId: state.playingTurnId, generation: state.playingGeneration });
    } else {
      log("playback_stop", { reason: endReason });
    }
    if (state.currentRecord) {
      state.currentRecord.playbackEndReason = endReason;
      state.currentRecord.endedAt = Date.now();
      var endDiag = ensureTurnDiagnostic(state.currentRecord.turnId);
      if (endDiag) {
        endDiag.generation = state.currentRecord.generation;
        endDiag.playbackEndedAt = state.currentRecord.endedAt;
        endDiag.playbackEndReason = endReason;
      }
      playbackRecords.push(state.currentRecord);
      if (playbackRecords.length > 500) playbackRecords.shift();
      state.currentRecord = null;
    }
    state.playingGeneration = null;
    state.playingTurnId = null;
    return { recorded: true, reason: endReason };
  }

  function normalizeSegmentIndex(value) {
    var n = nullableNumber(value);
    return n !== null && n >= 0 ? Math.floor(n) : 0;
  }

  function segmentRecordKey(turnId, segmentIndex, segmentId) {
    return stringOrEmpty(turnId) + ":" + stringOrEmpty(segmentId) + ":" + normalizeSegmentIndex(segmentIndex);
  }

  function segmentRecordKeyFromInfo(info) {
    info = info || {};
    return segmentRecordKey(info.turnId, info.segmentIndex, info.segmentId || info.earlyTtsSegmentId);
  }

  function sameSegmentRecord(a, b) {
    return segmentRecordKeyFromInfo(a) === segmentRecordKeyFromInfo(b);
  }

  function parentTurnIdFromSegmentId(value, marker) {
    var raw = stringOrEmpty(value);
    var markerIndex = raw.indexOf(marker);
    return markerIndex > 0 ? raw.slice(0, markerIndex) : "";
  }

  function parentTurnIdFromEarlySegmentId(value) {
    return parentTurnIdFromSegmentId(value, ":early:");
  }

  function parentTurnIdFromContinuationSegmentId(value) {
    return parentTurnIdFromSegmentId(value, ":continuation:");
  }

  function normalizeSegmentLane(value, fallback) {
    var lane = stringOrEmpty(value);
    if (lane === "early_tts" || lane === "continuation_tts" || lane === "main_tts" || lane === "presence_micro_response") return lane;
    return fallback || "main_tts";
  }

  function segmentInfoFrom(info) {
    info = info || {};
    var rawTurnId = stringOrEmpty(info.turnId || state.activeTurnId);
    var explicitSegmentId = stringOrEmpty(info.segmentId || info.earlyTtsSegmentId);
    var earlySegmentFromTurn = parentTurnIdFromEarlySegmentId(rawTurnId) ? rawTurnId : "";
    var earlySegmentFromExplicitId = parentTurnIdFromEarlySegmentId(explicitSegmentId) ? explicitSegmentId : "";
    var earlyTtsSegmentId = earlySegmentFromExplicitId || earlySegmentFromTurn;
    var continuationSegmentFromTurn = parentTurnIdFromContinuationSegmentId(rawTurnId) ? rawTurnId : "";
    var continuationSegmentFromExplicitId = parentTurnIdFromContinuationSegmentId(explicitSegmentId) ? explicitSegmentId : "";
    var continuationTtsSegmentId = continuationSegmentFromExplicitId || continuationSegmentFromTurn;
    var inferredParentTurnId = parentTurnIdFromEarlySegmentId(earlyTtsSegmentId || rawTurnId)
      || parentTurnIdFromContinuationSegmentId(continuationTtsSegmentId || rawTurnId);
    var parentTurnId = stringOrEmpty(info.parentTurnId) || inferredParentTurnId || rawTurnId;
    var identityLane = earlyTtsSegmentId ? "early_tts" : (continuationTtsSegmentId ? "continuation_tts" : "");
    var lane = identityLane || normalizeSegmentLane(info.lane, "main_tts");
    var segmentId = explicitSegmentId || (lane === "early_tts" || lane === "continuation_tts" ? rawTurnId : "");
    return {
      sessionId: stringOrEmpty(info.sessionId),
      turnId: parentTurnId,
      parentTurnId: parentTurnId,
      rawTurnId: rawTurnId,
      segmentId: segmentId,
      earlyTtsSegmentId: lane === "early_tts" ? (earlyTtsSegmentId || segmentId) : "",
      lane: lane,
      generation: nullableNumber(info.generation) !== null ? nullableNumber(info.generation) : state.activeGeneration,
      segmentIndex: normalizeSegmentIndex(info.segmentIndex),
      audioUri: stringOrEmpty(info.audioUri),
      textPreview: previewText(info.textPreview || info.text || ""),
      isFinalSegment: info.isFinalSegment === true,
      chunkIndex: normalizeSegmentIndex(info.chunkIndex),
      providerMode: safeSegmentDiagnosticText(info.providerMode, 80),
      chunkFormatClass: safeSegmentDiagnosticText(info.chunkFormatClass, 80),
      audioFormat: safeSegmentDiagnosticText(info.audioFormat, 80),
      byteLength: nullableNumber(info.byteLength),
      chunkSizeClass: safeSegmentDiagnosticText(info.chunkSizeClass, 40),
      chunkReceivedAt: nullableNumber(info.chunkReceivedAt),
      chunkPlayableAt: nullableNumber(info.chunkPlayableAt),
      queuedAt: nullableNumber(info.queuedAt),
      preloadStartAt: nullableNumber(info.preloadStartAt),
      loadedMetadataAt: nullableNumber(info.loadedMetadataAt || info.audioLoadedMetadataAt),
      canPlayAt: nullableNumber(info.canPlayAt || info.canplayAt || info.audioCanPlayAt),
      canPlayThroughAt: nullableNumber(info.canPlayThroughAt || info.canplaythroughAt || info.audioCanPlayThroughAt),
      playbackStartRequestedAt: nullableNumber(info.playbackStartRequestedAt || info.segmentPlaybackStartRequestedAt),
      browserStartLagMs: nullableNumber(info.browserStartLagMs),
      browserPlaybackEngine: safeSegmentDiagnosticText(info.browserPlaybackEngine, 40),
      webAudioSchedulerEnabled: info.webAudioSchedulerEnabled === true,
      webAudioDecodeStartAt: nullableNumber(info.webAudioDecodeStartAt),
      webAudioDecodeEndAt: nullableNumber(info.webAudioDecodeEndAt),
      webAudioDecodeMs: nullableNumber(info.webAudioDecodeMs),
      webAudioScheduledStartAt: nullableNumber(info.webAudioScheduledStartAt),
      webAudioActualStartAt: nullableNumber(info.webAudioActualStartAt),
      webAudioEndedAt: nullableNumber(info.webAudioEndedAt),
      webAudioScheduleLeadMs: nullableNumber(info.webAudioScheduleLeadMs),
      webAudioBoundaryRampMs: nullableNumber(info.webAudioBoundaryRampMs),
      webAudioTransitionGapMs: nullableNumber(info.webAudioTransitionGapMs),
      webAudioTransitionOverlapMs: nullableNumber(info.webAudioTransitionOverlapMs),
      fallbackToHtmlAudioReason: safeSegmentDiagnosticText(info.fallbackToHtmlAudioReason, 80),
      webAudioDecodeError: safeSegmentDiagnosticText(info.webAudioDecodeError, 160),
    };
  }

  function mergeSegmentPlaybackDiagnosticFields(target, source) {
    if (!target || !source) return target;
    var textFields = [
      "browserPlaybackEngine",
      "fallbackToHtmlAudioReason",
      "webAudioDecodeError",
    ];
    var numberFields = [
      "webAudioDecodeStartAt",
      "webAudioDecodeEndAt",
      "webAudioDecodeMs",
      "webAudioScheduledStartAt",
      "webAudioActualStartAt",
      "webAudioEndedAt",
      "webAudioScheduleLeadMs",
      "webAudioBoundaryRampMs",
      "webAudioTransitionGapMs",
      "webAudioTransitionOverlapMs",
    ];
    for (var i = 0; i < textFields.length; i += 1) {
      var textName = textFields[i];
      var textValue = safeSegmentDiagnosticText(source[textName], textName === "webAudioDecodeError" ? 160 : 80);
      if (textValue) target[textName] = textValue;
    }
    for (var j = 0; j < numberFields.length; j += 1) {
      var numberName = numberFields[j];
      var numberValue = nullableNumber(source[numberName]);
      if (numberValue !== null) target[numberName] = numberValue;
    }
    if (typeof source.webAudioSchedulerEnabled === "boolean") target.webAudioSchedulerEnabled = source.webAudioSchedulerEnabled;
    return target;
  }

  function safeSegmentDiagnosticText(value, maxChars) {
    return previewText(stringOrEmpty(value).replace(/[\r\n\t]+/g, " ").trim(), maxChars || 160);
  }

  function isCosyVoice3StreamingSegmentInfo(info) {
    return info && (info.providerMode === "cosyvoice3_http_chunked_wav"
      || info.chunkFormatClass === "wav_complete_per_chunk"
      || nullableNumber(info.chunkIndex) !== null);
  }

  function segmentPlaybackAudioUriKeyFromInfo(info) {
    if (!info || !isCosyVoice3StreamingSegmentInfo(info)) return "";
    var audioUri = stringOrEmpty(info.audioUri);
    if (!audioUri || audioUri.indexOf("/audio/tts-audio/") !== 0) return "";
    var sessionScope = stringOrEmpty(info.sessionId) || "session";
    var turnScope = stringOrEmpty(info.parentTurnId || info.turnId) || "turn";
    return sessionScope + ":" + turnScope + ":" + audioUri;
  }

  function markAcceptedSegmentPlaybackRecord(info) {
    var recordKey = segmentRecordKeyFromInfo(info);
    acceptedSegmentPlaybackRecordKeys[recordKey] = true;
    var audioUriKey = segmentPlaybackAudioUriKeyFromInfo(info);
    if (audioUriKey) acceptedSegmentPlaybackAudioUriKeys[audioUriKey] = recordKey;
  }

  function shouldSuppressSegmentPlaybackDuplicateAudioUri(info) {
    var recordKey = segmentRecordKeyFromInfo(info);
    if (acceptedSegmentPlaybackRecordKeys[recordKey]) return false;
    if (suppressedSegmentPlaybackRecordKeys[recordKey]) return true;
    var audioUriKey = segmentPlaybackAudioUriKeyFromInfo(info);
    return !!(audioUriKey && acceptedSegmentPlaybackAudioUriKeys[audioUriKey]);
  }

  function recordSegmentDuplicateAudioUriSuppressed(info, phase) {
    var rec = segmentInfoFrom(info);
    var recordKey = segmentRecordKeyFromInfo(rec);
    var firstSuppression = suppressedSegmentPlaybackRecordKeys[recordKey] !== true;
    suppressedSegmentPlaybackRecordKeys[recordKey] = true;
    if (firstSuppression) {
      var diag = ensureTurnDiagnostic(rec.turnId);
      if (diag) {
        diag.cosyVoice3StreamingDuplicateAudioUriSuppressedCount = (nullableNumber(diag.cosyVoice3StreamingDuplicateAudioUriSuppressedCount) || 0) + 1;
      }
      log("cosyvoice3_streaming_duplicate_audio_uri_suppressed", {
        turnId: rec.turnId,
        parentTurnId: rec.parentTurnId,
        rawTurnId: rec.rawTurnId,
        segmentId: rec.segmentId,
        lane: rec.lane,
        generation: rec.generation,
        segmentIndex: rec.segmentIndex,
        chunkIndex: rec.chunkIndex,
        audioUri: rec.audioUri,
        providerMode: rec.providerMode,
        chunkFormatClass: rec.chunkFormatClass,
        phase: safeSegmentDiagnosticText(phase || "unknown", 40),
        reason: "duplicate_audio_uri",
      });
    }
    rec.played = false;
    rec.attempted = false;
    rec.segmentPlaybackState = "suppressed";
    rec.status = "suppressed";
    rec.playbackEndReason = "streaming_segment_suppressed_duplicate_audio_uri";
    rec.duplicateSuppressed = true;
    return Object.assign({}, rec);
  }

  function markCompletedSegmentPlaybackRecord(info) {
    completedSegmentPlaybackRecordKeys[segmentRecordKeyFromInfo(info)] = true;
  }

  function shouldSuppressSegmentPlaybackAlreadyEnded(info) {
    return !!completedSegmentPlaybackRecordKeys[segmentRecordKeyFromInfo(info)];
  }

  function recordSegmentPlaybackDuplicateSuppressed(info, phase) {
    var rec = segmentInfoFrom(info);
    var diag = ensureTurnDiagnostic(rec.turnId);
    if (diag) {
      diag.cosyVoice3StreamingDuplicatePlaybackSuppressedCount = (nullableNumber(diag.cosyVoice3StreamingDuplicatePlaybackSuppressedCount) || 0) + 1;
    }
    log("streaming_segment_playback_duplicate_suppressed", {
      turnId: rec.turnId,
      parentTurnId: rec.parentTurnId,
      rawTurnId: rec.rawTurnId,
      segmentId: rec.segmentId,
      lane: rec.lane,
      generation: rec.generation,
      segmentIndex: rec.segmentIndex,
      chunkIndex: rec.chunkIndex,
      audioUri: rec.audioUri,
      providerMode: rec.providerMode,
      chunkFormatClass: rec.chunkFormatClass,
      phase: safeSegmentDiagnosticText(phase || "unknown", 40),
      reason: "segment_already_ended",
    });
    rec.played = false;
    rec.attempted = false;
    rec.segmentPlaybackState = "suppressed";
    rec.status = "suppressed";
    rec.playbackEndReason = "streaming_segment_suppressed_duplicate_lifecycle";
    rec.duplicateSuppressed = true;
    return Object.assign({}, rec);
  }

  function buildEarlyTtsPlaybackTruthItem(rec, playbackState, eventAt) {
    if (!rec || rec.lane !== "early_tts") return null;
    if (playbackState !== "playback_ready" && playbackState !== "playback_started" && playbackState !== "playback_ended") return null;
    var parentTurnId = stringOrEmpty(rec.parentTurnId || rec.turnId);
    var segmentId = stringOrEmpty(rec.segmentId || rec.earlyTtsSegmentId);
    if (!parentTurnId || !segmentId) return null;
    return {
      info: {
        parentTurnId: parentTurnId,
        segmentId: segmentId,
        lane: "early_tts",
      },
      playbackState: playbackState,
      eventAt: nullableNumber(eventAt) !== null ? Math.floor(nullableNumber(eventAt)) : Date.now(),
    };
  }

  function boundedEarlyTtsPlaybackTruthLogData(item, reason, retryAttempt) {
    var data = {
      parentTurnId: item.info.parentTurnId,
      segmentId: item.info.segmentId,
      lane: "early_tts",
      playbackState: item.playbackState,
      eventAt: item.eventAt,
      reason: reason || null,
    };
    if (nullableNumber(retryAttempt) !== null) data.retryAttempt = Math.floor(nullableNumber(retryAttempt));
    return data;
  }

  function cloneEarlyTtsPlaybackTruthItem(item) {
    return {
      info: {
        parentTurnId: item.info.parentTurnId,
        segmentId: item.info.segmentId,
        lane: "early_tts",
      },
      playbackState: item.playbackState,
      eventAt: item.eventAt,
    };
  }

  function clearEarlyTtsPlaybackTruthRetryTimers() {
    var clearFn = globalScope && typeof globalScope.clearTimeout === "function" ? globalScope.clearTimeout : null;
    if (clearFn) {
      for (var i = 0; i < earlyTtsPlaybackTruthRetryTimers.length; i += 1) {
        clearFn(earlyTtsPlaybackTruthRetryTimers[i]);
      }
    }
    earlyTtsPlaybackTruthRetryTimers = [];
  }

  function scheduleEarlyTtsPlaybackTruthReliabilityRetries(item) {
    var setFn = globalScope && typeof globalScope.setTimeout === "function" ? globalScope.setTimeout : null;
    if (!setFn) return;
    var retryItem = cloneEarlyTtsPlaybackTruthItem(item);
    for (var attempt = 1; attempt <= EARLY_TTS_PLAYBACK_TRUTH_RETRY_MAX_ATTEMPTS; attempt += 1) {
      (function scheduleAttempt(retryAttempt) {
        var timer = setFn(function retryEarlyTtsPlaybackTruth() {
          var nextTimers = [];
          for (var i = 0; i < earlyTtsPlaybackTruthRetryTimers.length; i += 1) {
            if (earlyTtsPlaybackTruthRetryTimers[i] !== timer) nextTimers.push(earlyTtsPlaybackTruthRetryTimers[i]);
          }
          earlyTtsPlaybackTruthRetryTimers = nextTimers;
          sendEarlyTtsPlaybackTruthItem(retryItem, { retryAttempt: retryAttempt });
        }, retryAttempt * EARLY_TTS_PLAYBACK_TRUTH_RETRY_INTERVAL_MS);
        earlyTtsPlaybackTruthRetryTimers.push(timer);
      })(attempt);
    }
  }

  function earlyTtsPlaybackTruthReporterResultStatus(result) {
    if (result === true || result === "sent") return "sent";
    if (result === false) return "queued";
    if (result && typeof result === "object") {
      var status = stringOrEmpty(result.status);
      if (status === "sent" || status === "queued" || status === "failed") return status;
    }
    return "sent";
  }

  function getEarlyTtsPlaybackTruthReporter() {
    return globalScope && typeof globalScope.__joiEarlyTtsPlaybackTruthReporter === "function"
      ? globalScope.__joiEarlyTtsPlaybackTruthReporter
      : null;
  }

  function enqueueEarlyTtsPlaybackTruth(item, reason) {
    earlyTtsPlaybackTruthQueue.push(item);
    if (earlyTtsPlaybackTruthQueue.length > EARLY_TTS_PLAYBACK_TRUTH_QUEUE_MAX) {
      earlyTtsPlaybackTruthQueue.shift();
      log("early_tts_playback_truth_upstream_dropped", boundedEarlyTtsPlaybackTruthLogData(item, "queue_overflow"));
    }
    log("early_tts_playback_truth_upstream_queued", boundedEarlyTtsPlaybackTruthLogData(item, reason || "reporter_unavailable"));
  }

  function sendEarlyTtsPlaybackTruthItem(item, options) {
    options = options || {};
    var retryAttempt = nullableNumber(options.retryAttempt);
    var isRetry = retryAttempt !== null;
    var reporter = getEarlyTtsPlaybackTruthReporter();
    if (!reporter) return { sent: false, queuedByReporter: false, reason: "reporter_unavailable" };
    try {
      var status = earlyTtsPlaybackTruthReporterResultStatus(reporter(item.info, item.playbackState, item.eventAt));
      if (status === "sent") {
        log(isRetry ? "early_tts_playback_truth_upstream_retry_sent" : "early_tts_playback_truth_upstream_sent", boundedEarlyTtsPlaybackTruthLogData(item, null, retryAttempt));
        return { sent: true, queuedByReporter: false, reason: null };
      }
      if (status === "queued") {
        log(isRetry ? "early_tts_playback_truth_upstream_retry_queued" : "early_tts_playback_truth_upstream_queued", boundedEarlyTtsPlaybackTruthLogData(item, "reporter_queued", retryAttempt));
        return { sent: false, queuedByReporter: true, reason: "reporter_queued" };
      }
      log(isRetry ? "early_tts_playback_truth_upstream_retry_failed" : "early_tts_playback_truth_upstream_failed", boundedEarlyTtsPlaybackTruthLogData(item, "reporter_failed", retryAttempt));
      return { sent: false, queuedByReporter: false, reason: "reporter_failed" };
    } catch (_err) {
      log(isRetry ? "early_tts_playback_truth_upstream_retry_failed" : "early_tts_playback_truth_upstream_failed", boundedEarlyTtsPlaybackTruthLogData(item, "reporter_exception", retryAttempt));
      return { sent: false, queuedByReporter: false, reason: "reporter_exception" };
    }
  }

  function reportEarlyTtsPlaybackTruth(rec, playbackState, eventAt) {
    var item = buildEarlyTtsPlaybackTruthItem(rec, playbackState, eventAt);
    if (!item) return;
    var result = sendEarlyTtsPlaybackTruthItem(item);
    if (result.sent) scheduleEarlyTtsPlaybackTruthReliabilityRetries(item);
    if (!result.sent && !result.queuedByReporter) enqueueEarlyTtsPlaybackTruth(item, result.reason);
  }

  function flushEarlyTtsPlaybackTruthQueue() {
    var remaining = [];
    var flushed = 0;
    for (var i = 0; i < earlyTtsPlaybackTruthQueue.length; i += 1) {
      var item = earlyTtsPlaybackTruthQueue[i];
      var result = sendEarlyTtsPlaybackTruthItem(item);
      if (result.sent || result.queuedByReporter) flushed += 1;
      if (result.sent) scheduleEarlyTtsPlaybackTruthReliabilityRetries(item);
      else if (!result.queuedByReporter) remaining.push(item);
    }
    earlyTtsPlaybackTruthQueue = remaining;
    return { flushed: flushed, queued: earlyTtsPlaybackTruthQueue.length };
  }

  function getEarlyTtsPlaybackTruthQueueState() {
    return {
      queued: earlyTtsPlaybackTruthQueue.length,
      max: EARLY_TTS_PLAYBACK_TRUTH_QUEUE_MAX,
      retryScheduled: earlyTtsPlaybackTruthRetryTimers.length,
      retryMaxAttempts: EARLY_TTS_PLAYBACK_TRUTH_RETRY_MAX_ATTEMPTS,
      retryIntervalMs: EARLY_TTS_PLAYBACK_TRUTH_RETRY_INTERVAL_MS,
    };
  }

  function setEarlyTtsPlaybackTruthReporterForTests(reporter) {
    if (globalScope) globalScope.__joiEarlyTtsPlaybackTruthReporter = typeof reporter === "function" ? reporter : undefined;
  }

  function liveSegmentRecords() {
    var out = [];
    var seen = Object.create(null);
    Object.keys(pendingSegmentPlaybackRecords).forEach(function (key) {
      if (pendingSegmentPlaybackRecords[key]) {
        seen[key] = true;
        out.push(pendingSegmentPlaybackRecords[key]);
      }
    });
    if (state.currentSegmentRecord) {
      var currentKey = segmentRecordKeyFromInfo(state.currentSegmentRecord);
      if (!seen[currentKey]) out.push(state.currentSegmentRecord);
    }
    return out;
  }

  function allSegmentPlaybackRecords() {
    var out = segmentPlaybackRecords.slice();
    var seen = Object.create(null);
    for (var i = 0; i < out.length; i += 1) {
      if (out[i]) seen[segmentRecordKeyFromInfo(out[i])] = true;
    }
    var live = liveSegmentRecords();
    for (var j = 0; j < live.length; j += 1) {
      if (!live[j]) continue;
      var key = segmentRecordKeyFromInfo(live[j]);
      if (!seen[key]) out.push(live[j]);
    }
    return out.map(function (rec) { return Object.assign({}, rec); });
  }

  function recordSegmentPlaybackReady(info) {
    var rec = segmentInfoFrom(info);
    rec.played = false;
    rec.attempted = false;
    rec.segmentPlaybackState = "ready";
    rec.status = "ready";
    rec.requestedAt = Date.now();
    rec.segmentPlaybackRequestedAt = rec.requestedAt;
    rec.readyAt = rec.requestedAt;
    if (nullableNumber(rec.queuedAt) === null) rec.queuedAt = rec.requestedAt;
    rec.playbackStartTurnId = null;
    rec.playbackEndReason = null;
    if (shouldSuppressSegmentPlaybackAlreadyEnded(rec)) return recordSegmentPlaybackDuplicateSuppressed(rec, "ready");
    if (shouldSuppressSegmentPlaybackDuplicateAudioUri(rec)) return recordSegmentDuplicateAudioUriSuppressed(rec, "ready");
    markAcceptedSegmentPlaybackRecord(rec);
    pendingSegmentPlaybackRecords[segmentRecordKeyFromInfo(rec)] = rec;
    reportEarlyTtsPlaybackTruth(rec, "playback_ready", rec.readyAt);
    var diag = ensureTurnDiagnostic(rec.turnId);
    if (diag) {
      diag.generation = rec.generation;
      diag.streamingVoiceEnabled = true;
      diag.segmentArtifactCount = Math.max(nullableNumber(diag.segmentArtifactCount) || 0, rec.segmentIndex + 1);
      if (nullableNumber(diag.ttsFirstSegmentArtifactReadyAt) === null) {
        diag.ttsFirstSegmentArtifactReadyAt = rec.readyAt;
        diag.ttsFirstSegmentTextReadyAt = rec.readyAt;
      }
    }
    log("streaming_segment_audio_ready", {
      turnId: rec.turnId,
      parentTurnId: rec.parentTurnId,
      rawTurnId: rec.rawTurnId,
      segmentId: rec.segmentId,
      lane: rec.lane,
      generation: rec.generation,
      segmentIndex: rec.segmentIndex,
      audioUri: rec.audioUri,
      chunkIndex: rec.chunkIndex,
      providerMode: rec.providerMode,
      chunkFormatClass: rec.chunkFormatClass,
      audioFormat: rec.audioFormat,
      textPreviewLength: rec.textPreview.length,
      isFinalSegment: rec.isFinalSegment,
    });
    return Object.assign({}, rec);
  }

  function recordSegmentPlaybackAttempt(info) {
    var base = segmentInfoFrom(info);
    if (shouldSuppressSegmentPlaybackDuplicateAudioUri(base)) return recordSegmentDuplicateAudioUriSuppressed(base, "attempt");
    if (shouldSuppressSegmentPlaybackAlreadyEnded(base)) return recordSegmentPlaybackDuplicateSuppressed(base, "attempt");
    var key = segmentRecordKeyFromInfo(base);
    var rec = pendingSegmentPlaybackRecords[key] || (state.currentSegmentRecord && sameSegmentRecord(state.currentSegmentRecord, base) ? state.currentSegmentRecord : base);
    delete pendingSegmentPlaybackRecords[key];
    mergeSegmentPlaybackDiagnosticFields(rec, base);
    if (nullableNumber(base.playbackStartRequestedAt) !== null) rec.playbackStartRequestedAt = base.playbackStartRequestedAt;
    rec.played = rec.played === true;
    rec.attempted = true;
    rec.segmentPlaybackState = "attempting";
    rec.status = "attempting";
    rec.segmentPlaybackAttemptedAt = Date.now();
    rec.attemptedAt = rec.segmentPlaybackAttemptedAt;
    if (nullableNumber(rec.playbackStartRequestedAt) === null) rec.playbackStartRequestedAt = rec.segmentPlaybackAttemptedAt;
    rec.playbackStartTurnId = null;
    rec.playbackEndReason = null;
    markAcceptedSegmentPlaybackRecord(rec);
    state.currentSegmentRecord = rec;
    var diag = ensureTurnDiagnostic(rec.turnId);
    if (diag) {
      diag.generation = rec.generation;
      if (nullableNumber(diag.ttsFirstSegmentPlaybackAttemptedAt) === null) diag.ttsFirstSegmentPlaybackAttemptedAt = rec.segmentPlaybackAttemptedAt;
    }
    log("streaming_segment_playback_attempt", {
      turnId: rec.turnId,
      parentTurnId: rec.parentTurnId,
      rawTurnId: rec.rawTurnId,
      segmentId: rec.segmentId,
      lane: rec.lane,
      generation: rec.generation,
      segmentIndex: rec.segmentIndex,
      audioUri: rec.audioUri,
      chunkIndex: rec.chunkIndex,
      providerMode: rec.providerMode,
      chunkFormatClass: rec.chunkFormatClass,
      audioFormat: rec.audioFormat,
    });
    return Object.assign({}, rec);
  }

  function recordSegmentPlaybackStart(info) {
    var base = segmentInfoFrom(info);
    if (shouldSuppressSegmentPlaybackDuplicateAudioUri(base)) return recordSegmentDuplicateAudioUriSuppressed(base, "start");
    if (shouldSuppressSegmentPlaybackAlreadyEnded(base)) return recordSegmentPlaybackDuplicateSuppressed(base, "start");
    var key = segmentRecordKeyFromInfo(base);
    var rec = state.currentSegmentRecord && sameSegmentRecord(state.currentSegmentRecord, base)
      ? state.currentSegmentRecord
      : (pendingSegmentPlaybackRecords[key] || base);
    delete pendingSegmentPlaybackRecords[key];
    mergeSegmentPlaybackDiagnosticFields(rec, base);
    rec.played = true;
    rec.attempted = rec.attempted === true;
    rec.segmentPlaybackState = "playing";
    rec.status = "playing";
    rec.segmentPlaybackPlayResolvedAt = Date.now();
    rec.startedAt = rec.segmentPlaybackPlayResolvedAt;
    if (nullableNumber(rec.playbackStartRequestedAt) === null) rec.playbackStartRequestedAt = nullableNumber(rec.segmentPlaybackAttemptedAt) !== null ? rec.segmentPlaybackAttemptedAt : rec.startedAt;
    rec.browserStartLagMs = nullableNumber(rec.playbackStartRequestedAt) !== null ? Math.max(0, rec.startedAt - rec.playbackStartRequestedAt) : null;
    rec.playbackStartTurnId = rec.turnId;
    rec.playbackEndReason = null;
    markAcceptedSegmentPlaybackRecord(rec);
    state.currentSegmentRecord = rec;
    var diag = ensureTurnDiagnostic(rec.turnId);
    if (diag) {
      diag.generation = rec.generation;
      if (nullableNumber(diag.ttsFirstSegmentPlaybackStartedAt) === null) diag.ttsFirstSegmentPlaybackStartedAt = rec.startedAt;
    }
    log("streaming_segment_playback_start", {
      turnId: rec.turnId,
      parentTurnId: rec.parentTurnId,
      rawTurnId: rec.rawTurnId,
      segmentId: rec.segmentId,
      lane: rec.lane,
      generation: rec.generation,
      segmentIndex: rec.segmentIndex,
      audioUri: rec.audioUri,
      chunkIndex: rec.chunkIndex,
      providerMode: rec.providerMode,
      chunkFormatClass: rec.chunkFormatClass,
      audioFormat: rec.audioFormat,
    });
    reportEarlyTtsPlaybackTruth(rec, "playback_started", rec.startedAt);
    return Object.assign({}, rec);
  }

  function recordSegmentPlaybackEnd(reason, info) {
    var base = segmentInfoFrom(info);
    if (shouldSuppressSegmentPlaybackDuplicateAudioUri(base)) return recordSegmentDuplicateAudioUriSuppressed(base, "end");
    if (shouldSuppressSegmentPlaybackAlreadyEnded(base)) return recordSegmentPlaybackDuplicateSuppressed(base, "end");
    var key = segmentRecordKeyFromInfo(base);
    var rec = state.currentSegmentRecord && sameSegmentRecord(state.currentSegmentRecord, base)
      ? state.currentSegmentRecord
      : (pendingSegmentPlaybackRecords[key] || base);
    delete pendingSegmentPlaybackRecords[key];
    mergeSegmentPlaybackDiagnosticFields(rec, base);
    rec.played = rec.played === true;
    rec.segmentPlaybackState = "ended";
    rec.status = "ended";
    rec.endedAt = Date.now();
    rec.playbackEndedAt = rec.endedAt;
    rec.playbackEndReason = reason === "natural" ? "streaming_segment_end_natural" : "streaming_segment_" + stringOrEmpty(reason || "ended");
    if (state.currentSegmentRecord && sameSegmentRecord(state.currentSegmentRecord, rec)) {
      state.currentSegmentRecord = null;
    }
    markAcceptedSegmentPlaybackRecord(rec);
    var diag = ensureTurnDiagnostic(rec.turnId);
    if (diag) {
      diag.generation = rec.generation;
      if (nullableNumber(diag.ttsFirstSegmentPlaybackEndedAt) === null) diag.ttsFirstSegmentPlaybackEndedAt = rec.endedAt;
      diag.segmentPlaybackTruthStatus = "truthful";
    }
    markCompletedSegmentPlaybackRecord(rec);
    segmentPlaybackRecords.push(rec);
    if (segmentPlaybackRecords.length > 500) segmentPlaybackRecords.shift();
    log("streaming_segment_playback_end", {
      turnId: rec.turnId,
      parentTurnId: rec.parentTurnId,
      rawTurnId: rec.rawTurnId,
      segmentId: rec.segmentId,
      lane: rec.lane,
      generation: rec.generation,
      segmentIndex: rec.segmentIndex,
      chunkIndex: rec.chunkIndex,
      providerMode: rec.providerMode,
      chunkFormatClass: rec.chunkFormatClass,
      audioFormat: rec.audioFormat,
      reason: rec.playbackEndReason,
      played: rec.played,
    });
    reportEarlyTtsPlaybackTruth(rec, "playback_ended", rec.endedAt);
    return Object.assign({}, rec);
  }

  function recordSegmentPlaybackCanceled(info) {
    info = info || {};
    var base = segmentInfoFrom(info);
    if (shouldSuppressSegmentPlaybackDuplicateAudioUri(base)) return recordSegmentDuplicateAudioUriSuppressed(base, "cancel");
    if (shouldSuppressSegmentPlaybackAlreadyEnded(base)) return recordSegmentPlaybackDuplicateSuppressed(base, "cancel");
    var key = segmentRecordKeyFromInfo(base);
    var rec = pendingSegmentPlaybackRecords[key] || (state.currentSegmentRecord && sameSegmentRecord(state.currentSegmentRecord, base) ? state.currentSegmentRecord : base);
    delete pendingSegmentPlaybackRecords[key];
    mergeSegmentPlaybackDiagnosticFields(rec, base);
    if (state.currentSegmentRecord && sameSegmentRecord(state.currentSegmentRecord, rec)) state.currentSegmentRecord = null;
    markAcceptedSegmentPlaybackRecord(rec);
    rec.played = rec.played === true;
    rec.segmentPlaybackState = "canceled";
    rec.status = "canceled";
    rec.endedAt = Date.now();
    rec.disabledReason = safeSegmentDiagnosticText(info && info.reason ? info.reason : "unknown", 80);
    rec.segmentPlaybackDisabledReason = rec.disabledReason;
    rec.playbackEndReason = "streaming_segment_canceled_" + rec.disabledReason;
    if (info.reason === "autoplay_rejected" || info.rejectionName || info.rejectionMessage) {
      rec.attempted = true;
      if (nullableNumber(rec.segmentPlaybackAttemptedAt) === null) rec.segmentPlaybackAttemptedAt = rec.endedAt;
      rec.segmentPlaybackPlayRejectedAt = rec.endedAt;
      rec.segmentPlaybackRejectName = safeSegmentDiagnosticText(info.rejectionName || "Error", 80);
      rec.errorClass = rec.segmentPlaybackRejectName;
      rec.segmentPlaybackRejectMessage = safeSegmentDiagnosticText(info.rejectionMessage || "play rejected", 240);
    }
    var diag = ensureTurnDiagnostic(rec.turnId);
    if (diag) {
      diag.generation = rec.generation;
      if (nullableNumber(diag.ttsFirstSegmentPlaybackEndedAt) === null) diag.ttsFirstSegmentPlaybackEndedAt = rec.endedAt;
      if (nullableNumber(rec.segmentPlaybackPlayRejectedAt) !== null && nullableNumber(diag.ttsFirstSegmentPlaybackRejectedAt) === null) {
        diag.ttsFirstSegmentPlaybackRejectedAt = rec.segmentPlaybackPlayRejectedAt;
      }
      diag.segmentPlaybackTruthStatus = "truthful";
    }
    markCompletedSegmentPlaybackRecord(rec);
    segmentPlaybackRecords.push(rec);
    if (segmentPlaybackRecords.length > 500) segmentPlaybackRecords.shift();
    log("streaming_segment_playback_canceled", {
      turnId: rec.turnId,
      parentTurnId: rec.parentTurnId,
      rawTurnId: rec.rawTurnId,
      segmentId: rec.segmentId,
      lane: rec.lane,
      generation: rec.generation,
      segmentIndex: rec.segmentIndex,
      chunkIndex: rec.chunkIndex,
      providerMode: rec.providerMode,
      chunkFormatClass: rec.chunkFormatClass,
      audioFormat: rec.audioFormat,
      reason: rec.playbackEndReason,
      played: rec.played,
      rejectName: rec.segmentPlaybackRejectName || "",
      rejectMessageLength: rec.segmentPlaybackRejectMessage ? rec.segmentPlaybackRejectMessage.length : 0,
    });
    return Object.assign({}, rec);
  }

  function segmentPlaybackRecordsForTurn(turnId) {
    var out = [];
    var records = allSegmentPlaybackRecords();
    var id = stringOrEmpty(turnId);
    for (var i = 0; i < records.length; i += 1) {
      if (!records[i]) continue;
      if (
        records[i].turnId === id
        || records[i].parentTurnId === id
        || records[i].segmentId === id
        || records[i].earlyTtsSegmentId === id
      ) {
        out.push(Object.assign({}, records[i]));
      }
    }
    return out;
  }

  function hasSegmentPlaybackForTurn(turnId) {
    var records = segmentPlaybackRecordsForTurn(turnId);
    for (var i = 0; i < records.length; i += 1) {
      if (records[i] && records[i].played === true) return true;
    }
    return false;
  }

  function hasPendingOrActiveSegmentPlaybackForTurn(turnId) {
    var records = liveSegmentRecords();
    var id = stringOrEmpty(turnId);
    for (var i = 0; i < records.length; i += 1) {
      if (!records[i]) continue;
      if (
        records[i].turnId === id
        || records[i].parentTurnId === id
        || records[i].segmentId === id
        || records[i].earlyTtsSegmentId === id
      ) return true;
    }
    return false;
  }

  function presenceRecordKey(turnId, assetId) {
    return stringOrEmpty(turnId) + "::" + stringOrEmpty(assetId || "presence");
  }

  function sanitizePresenceMicroResponsePlaybackUri(value) {
    var uri = stringOrEmpty(value).trim();
    if (!uri || uri.indexOf("/data/") === 0) return "";
    if (uri.indexOf("/audio/tts-audio/presence-micro-response/") !== 0) return "";
    return uri.slice(0, 240);
  }

  function presenceMicroResponseInfoFrom(info) {
    info = info || {};
    var turnId = stringOrEmpty(info.turnId || info.turn_id || info.linkedTurnId || info.linked_turn_id);
    var assetId = safeSegmentDiagnosticText(info.assetId || info.asset_id || info.presenceMicroResponseAssetId || "", 120);
    return {
      turnId: turnId,
      assetId: assetId,
      assetHash: safeSegmentDiagnosticText(info.assetHash || info.asset_hash || info.presenceMicroResponseAssetHash || "", 96),
      assetDurationMs: nullableNumber(info.assetDurationMs || info.asset_duration_ms || info.presenceMicroResponseAssetDurationMs),
      playbackUri: sanitizePresenceMicroResponsePlaybackUri(info.playbackUri || info.playback_uri || info.presenceMicroResponsePlaybackUri),
      requestedAt: nullableNumber(info.requestedAt || info.requested_at || info.presenceMicroResponseRequestedAt),
      queuedAt: nullableNumber(info.queuedAt || info.queued_at || info.presenceMicroResponsePlaybackQueuedAt),
      noSelfTriggerStatus: safeSegmentDiagnosticText(info.noSelfTriggerStatus || info.no_self_trigger_status || info.presenceMicroResponseNoSelfTriggerStatus || "", 80),
      cooldownStatus: safeSegmentDiagnosticText(info.cooldownStatus || info.cooldown_status || info.presenceMicroResponseCooldownStatus || "", 80),
      riskGateStatus: safeSegmentDiagnosticText(info.riskGateStatus || info.risk_gate_status || info.presenceMicroResponseRiskGateStatus || "", 80),
      mainResponsePolicy: safeSegmentDiagnosticText(info.mainResponsePolicy || info.main_response_policy || info.presenceMicroResponseMainResponsePolicy || "", 120),
    };
  }

  function allPresenceMicroResponsePlaybackRecords() {
    var out = presenceMicroResponsePlaybackRecords.slice();
    var seen = Object.create(null);
    for (var i = 0; i < out.length; i += 1) {
      if (out[i]) seen[presenceRecordKey(out[i].turnId, out[i].assetId)] = true;
    }
    Object.keys(pendingPresenceMicroResponsePlaybackRecords).forEach(function (key) {
      if (!seen[key] && pendingPresenceMicroResponsePlaybackRecords[key]) out.push(pendingPresenceMicroResponsePlaybackRecords[key]);
    });
    return out.map(function (rec) { return Object.assign({}, rec); });
  }

  function presenceMicroResponsePlaybackRecordsForTurn(turnId) {
    var out = [];
    var records = allPresenceMicroResponsePlaybackRecords();
    for (var i = 0; i < records.length; i += 1) {
      if (records[i] && records[i].turnId === turnId) out.push(Object.assign({}, records[i]));
    }
    return out;
  }

  function applyPresenceMicroResponseDiag(rec, truthStatus) {
    var diag = ensureTurnDiagnostic(rec.turnId);
    if (!diag) return;
    diag.presenceMicroResponseAssetId = rec.assetId;
    diag.presenceMicroResponseAssetHash = rec.assetHash;
    diag.presenceMicroResponseAssetDurationMs = rec.assetDurationMs;
    diag.presenceMicroResponsePlaybackRequestedAt = rec.requestedAt;
    if (nullableNumber(rec.queuedAt) !== null) diag.presenceMicroResponsePlaybackQueuedAt = rec.queuedAt;
    if (nullableNumber(rec.presenceMicroResponsePlaybackAttemptedAt) !== null) diag.presenceMicroResponsePlaybackAttemptedAt = rec.presenceMicroResponsePlaybackAttemptedAt;
    if (nullableNumber(rec.startedAt) !== null) diag.presenceMicroResponsePlaybackStartedAt = rec.startedAt;
    if (nullableNumber(rec.endedAt) !== null) diag.presenceMicroResponsePlaybackEndedAt = rec.endedAt;
    if (nullableNumber(rec.canceledAt) !== null) diag.presenceMicroResponsePlaybackCanceledAt = rec.canceledAt;
    if (rec.playbackEndReason) diag.presenceMicroResponsePlaybackEndReason = rec.playbackEndReason;
    if (rec.presenceMicroResponseCancelReason) diag.presenceMicroResponseCancelReason = rec.presenceMicroResponseCancelReason;
    if (rec.noSelfTriggerStatus) diag.presenceMicroResponseNoSelfTriggerStatus = rec.noSelfTriggerStatus;
    if (rec.cooldownStatus) diag.presenceMicroResponseCooldownStatus = rec.cooldownStatus;
    if (rec.riskGateStatus) diag.presenceMicroResponseRiskGateStatus = rec.riskGateStatus;
    if (rec.mainResponsePolicy) diag.presenceMicroResponseMainResponsePolicy = rec.mainResponsePolicy;
    diag.presenceMicroResponseTruthStatus = truthStatus || rec.presenceMicroResponseTruthStatus || "playback_requested_not_yet_observed";
  }

  function recordPresenceMicroResponsePlaybackRequest(info) {
    if (!isPresenceMicroResponseAudibleLaneEnabled(globalScope)) return null;
    var base = presenceMicroResponseInfoFrom(info);
    if (!base.turnId || !base.assetId) return null;
    var rec = Object.assign({}, base, {
      played: false,
      attempted: false,
      presenceMicroResponsePlaybackState: "queued",
      presenceMicroResponseTruthStatus: "playback_requested_not_yet_observed",
      playbackEndReason: null,
    });
    pendingPresenceMicroResponsePlaybackRecords[presenceRecordKey(rec.turnId, rec.assetId)] = rec;
    upsertTurnTranscript({
      turnId: rec.turnId,
      generation: null,
      startedAt: rec.requestedAt,
      finishedAt: null,
      userText: "",
      transcriptTextFinal: "",
      transcriptTextPartial: "",
      assistantText: "",
      playbackEndReason: null,
      status: "presence_micro_response_pending",
    });
    applyPresenceMicroResponseDiag(rec, rec.presenceMicroResponseTruthStatus);
    log("presence_micro_response_playback_request", {
      turnId: rec.turnId,
      assetId: rec.assetId,
      playbackUri: rec.playbackUri,
      assetDurationMs: rec.assetDurationMs,
    });
    return Object.assign({}, rec);
  }

  function recordPresenceMicroResponsePlaybackAttempt(info) {
    var base = presenceMicroResponseInfoFrom(info);
    var key = presenceRecordKey(base.turnId, base.assetId);
    var rec = pendingPresenceMicroResponsePlaybackRecords[key] || Object.assign({}, base, {
      played: false,
      attempted: false,
      presenceMicroResponsePlaybackState: "queued",
      playbackEndReason: null,
    });
    rec.attempted = true;
    rec.presenceMicroResponsePlaybackState = "attempting";
    rec.presenceMicroResponsePlaybackAttemptedAt = Date.now();
    rec.presenceMicroResponseTruthStatus = "playback_attempted";
    pendingPresenceMicroResponsePlaybackRecords[key] = rec;
    applyPresenceMicroResponseDiag(rec, rec.presenceMicroResponseTruthStatus);
    log("presence_micro_response_playback_attempt", { turnId: rec.turnId, assetId: rec.assetId, playbackUri: rec.playbackUri });
    return Object.assign({}, rec);
  }

  function recordPresenceMicroResponsePlaybackStart(info) {
    var base = presenceMicroResponseInfoFrom(info);
    var key = presenceRecordKey(base.turnId, base.assetId);
    var rec = pendingPresenceMicroResponsePlaybackRecords[key] || Object.assign({}, base, {
      played: false,
      attempted: false,
      playbackEndReason: null,
    });
    rec.played = true;
    rec.attempted = rec.attempted === true;
    rec.presenceMicroResponsePlaybackState = "playing";
    rec.startedAt = Date.now();
    rec.presenceMicroResponseTruthStatus = "playback_started";
    pendingPresenceMicroResponsePlaybackRecords[key] = rec;
    applyPresenceMicroResponseDiag(rec, rec.presenceMicroResponseTruthStatus);
    log("presence_micro_response_playback_start", { turnId: rec.turnId, assetId: rec.assetId, playbackUri: rec.playbackUri });
    return Object.assign({}, rec);
  }

  function recordPresenceMicroResponsePlaybackEnd(reason, info) {
    var base = presenceMicroResponseInfoFrom(info);
    var key = presenceRecordKey(base.turnId, base.assetId);
    var rec = pendingPresenceMicroResponsePlaybackRecords[key] || Object.assign({}, base, {
      played: false,
      attempted: false,
    });
    delete pendingPresenceMicroResponsePlaybackRecords[key];
    rec.played = rec.played === true;
    rec.presenceMicroResponsePlaybackState = "ended";
    rec.endedAt = Date.now();
    rec.presenceMicroResponseTruthStatus = rec.played ? "played_truthful" : "canceled_truthful";
    rec.playbackEndReason = reason === "natural" ? "presence_micro_response_end_natural" : "presence_micro_response_" + stringOrEmpty(reason || "ended");
    applyPresenceMicroResponseDiag(rec, rec.presenceMicroResponseTruthStatus);
    presenceMicroResponsePlaybackRecords.push(rec);
    if (presenceMicroResponsePlaybackRecords.length > 500) presenceMicroResponsePlaybackRecords.shift();
    log("presence_micro_response_playback_end", { turnId: rec.turnId, assetId: rec.assetId, reason: rec.playbackEndReason, played: rec.played });
    return Object.assign({}, rec);
  }

  function presenceMicroResponseCancelReason(value) {
    var reason = safeSegmentDiagnosticText(value || "canceled", 80).replace(/[^A-Za-z0-9_.:-]+/g, "_");
    return reason || "canceled";
  }

  function recordPresenceMicroResponsePlaybackCanceled(reason, info) {
    var base = presenceMicroResponseInfoFrom(info);
    var key = presenceRecordKey(base.turnId, base.assetId);
    var rec = pendingPresenceMicroResponsePlaybackRecords[key] || Object.assign({}, base, {
      played: false,
      attempted: false,
    });
    delete pendingPresenceMicroResponsePlaybackRecords[key];
    var cancelReason = presenceMicroResponseCancelReason(reason);
    rec.played = false;
    rec.attempted = rec.attempted === true;
    rec.presenceMicroResponsePlaybackState = "canceled";
    rec.canceledAt = Date.now();
    rec.endedAt = rec.canceledAt;
    rec.presenceMicroResponseCanceledAt = rec.canceledAt;
    rec.presenceMicroResponseCancelReason = cancelReason;
    rec.presenceMicroResponseTruthStatus = "canceled_truthful";
    rec.playbackEndReason = "presence_micro_response_canceled_" + cancelReason;
    if (info && typeof info.rejectionName === "string") {
      rec.presenceMicroResponseRejectName = safeSegmentDiagnosticText(info.rejectionName, 80);
    }
    if (info && typeof info.rejectionMessage === "string") {
      rec.presenceMicroResponseRejectMessage = safeSegmentDiagnosticText(info.rejectionMessage, 160);
    }
    applyPresenceMicroResponseDiag(rec, rec.presenceMicroResponseTruthStatus);
    presenceMicroResponsePlaybackRecords.push(rec);
    if (presenceMicroResponsePlaybackRecords.length > 500) presenceMicroResponsePlaybackRecords.shift();
    log("presence_micro_response_playback_canceled", {
      turnId: rec.turnId,
      assetId: rec.assetId,
      reason: rec.playbackEndReason,
      attempted: rec.attempted,
      played: false,
    });
    return Object.assign({}, rec);
  }

  function clearCurrentPresenceMicroResponsePlayback(audio) {
    if (state.currentPresenceMicroResponseAudio === audio) {
      state.currentPresenceMicroResponseAudio = null;
      state.currentPresenceMicroResponseRecord = null;
    }
  }

  function cancelCurrentPresenceMicroResponsePlayback(reason) {
    var audio = state.currentPresenceMicroResponseAudio;
    var rec = state.currentPresenceMicroResponseRecord;
    if (!rec) return { recorded: false, reason: reason || "none_active" };
    state.currentPresenceMicroResponseAudio = null;
    state.currentPresenceMicroResponseRecord = null;
    var out = recordPresenceMicroResponsePlaybackCanceled(reason || "stop_playback", rec);
    if (audio && typeof audio.pause === "function") {
      try { audio.pause(); } catch (_e) { /* defensive */ }
    }
    return out;
  }

  function playPresenceMicroResponseAudio(info, win) {
    win = win || globalScope;
    if (!isPresenceMicroResponseAudibleLaneEnabled(win)) {
      log("presence_micro_response_playback_blocked", { reason: "flag_off" });
      return Promise.resolve({ played: false, reason: "flag_off" });
    }
    var base = presenceMicroResponseInfoFrom(info);
    if (!base.turnId || !base.assetId) {
      log("presence_micro_response_playback_blocked", { reason: "invalid_request" });
      return Promise.resolve({ played: false, reason: "invalid_request" });
    }
    if (!base.playbackUri) {
      return Promise.resolve(recordPresenceMicroResponsePlaybackCanceled("invalid_playback_uri", base));
    }
    if (!isPlaybackArmed()) {
      return Promise.resolve(recordPresenceMicroResponsePlaybackCanceled("not_armed", base));
    }
    var AudioCtor = win && win.Audio;
    if (typeof AudioCtor !== "function") {
      return Promise.resolve(recordPresenceMicroResponsePlaybackCanceled("no_audio_constructor", base));
    }
    var audio;
    try {
      audio = new AudioCtor(base.playbackUri);
    } catch (err) {
      return Promise.resolve(recordPresenceMicroResponsePlaybackCanceled("audio_create_error", Object.assign({}, base, {
        rejectionMessage: String(err && err.message ? err.message : err),
      })));
    }
    if (!audio || typeof audio.play !== "function") {
      return Promise.resolve(recordPresenceMicroResponsePlaybackCanceled("no_audio_element", base));
    }
    try { audio.preload = "auto"; } catch (_e) { /* defensive */ }

    recordPresenceMicroResponsePlaybackAttempt(base);
    state.currentPresenceMicroResponseAudio = audio;
    state.currentPresenceMicroResponseRecord = Object.assign({}, base);

    var terminal = false;
    var started = false;
    function isCurrent() {
      return state.currentPresenceMicroResponseAudio === audio;
    }
    function markStarted() {
      if (terminal || started || !isCurrent()) return;
      started = true;
      recordPresenceMicroResponsePlaybackStart(base);
    }
    function markEnded(reason) {
      if (terminal || !isCurrent()) return;
      terminal = true;
      recordPresenceMicroResponsePlaybackEnd(reason || "natural", base);
      clearCurrentPresenceMicroResponsePlayback(audio);
    }
    function markCanceled(reason, extra) {
      if (terminal || !isCurrent()) return;
      terminal = true;
      recordPresenceMicroResponsePlaybackCanceled(reason, Object.assign({}, base, extra || {}));
      clearCurrentPresenceMicroResponsePlayback(audio);
    }
    function addListener(name, fn) {
      if (audio && typeof audio.addEventListener === "function") {
        try { audio.addEventListener(name, fn); } catch (_e) { /* defensive */ }
      }
    }

    addListener("canplay", function () {
      if (!isCurrent()) return;
      log("presence_micro_response_media_canplay", { turnId: base.turnId, assetId: base.assetId, playbackUri: base.playbackUri });
    });
    addListener("playing", markStarted);
    addListener("play", markStarted);
    addListener("ended", function () { markEnded("natural"); });
    addListener("pause", function () {
      if (audio && audio.ended === true) return;
      markCanceled("paused");
    });
    addListener("error", function () { markCanceled("media_error"); });

    try {
      var maybePromise = audio.play();
      return Promise.resolve(maybePromise).then(function () {
        if (!terminal) markStarted();
        return { played: started, reason: terminal ? "terminal_observed" : (isCurrent() ? "autoplayed" : "not_current") };
      }).catch(function (err) {
        markCanceled("play_rejected", {
          rejectionName: String(err && err.name ? err.name : ""),
          rejectionMessage: String(err && err.message ? err.message : err),
        });
        return { played: false, reason: "play_rejected" };
      });
    } catch (err) {
      markCanceled("play_rejected", {
        rejectionName: String(err && err.name ? err.name : ""),
        rejectionMessage: String(err && err.message ? err.message : err),
      });
      return Promise.resolve({ played: false, reason: "play_rejected" });
    }
  }

  function recordFinalArtifactDeferredForSegment(info) {
    info = info || {};
    var turnId = stringOrEmpty(info.turnId || state.activeTurnId);
    var at = Date.now();
    var reason = safeSegmentDiagnosticText(info.reason || "segment_decision_pending", 120);
    var diag = ensureTurnDiagnostic(turnId);
    if (diag) {
      diag.finalArtifactDeferredForSegment = true;
      diag.finalArtifactDeferredReason = reason;
      diag.finalArtifactDeferredAt = at;
      diag.finalArtifactDeferredCount = (nullableNumber(diag.finalArtifactDeferredCount) || 0) + 1;
    }
    log("streaming_final_artifact_deferred_for_segment", {
      turnId: turnId,
      generation: nullableNumber(info.generation),
      reason: reason,
      attempt: nullableNumber(info.attempt),
      audioUri: stringOrEmpty(info.audioUri),
    });
    return { deferred: true, reason: reason, at: at };
  }

  /** Min-content gate: classify + log suppression for a transcript string. */
  function evaluateMinContent(text) {
    var d = evaluateMinContentGatePure(text);
    if (d.suppress) {
      log("min_content_suppressed", { reason: d.reason, length: d.normalized.length });
    }
    return d;
  }

  // ---- Live-Mic PTT Capture-Integrity Baseline (Docs/194) ----

  function resetCaptureCounters() {
    state.captureChunkSeq = 0;
    state.captureMetas = [];
    state.captureLastChecksum = null;
    state.captureDuplicateSuspect = 0;
    state.captureEnergyMin = Infinity;
    state.captureEnergyMax = -Infinity;
    state.captureEnergySum = 0;
    state.captureSilentCount = 0;
    state.captureClipCount = 0;
    state.captureSeqMonotonic = true;
    state.captureFirstChunkAtMs = null;
    state.captureLastChunkAtMs = null;
    // Per-phrase attempt ledger is per capture session — wipe it too so each
    // "Start mic (baseline)" / "Clear report" begins with a clean asr[].
    state.phraseAttempts = [];
    state.activePhraseAttempt = null;
    state.pendingAsrAttemptId = null;
    state.pendingEarlyFinal = null;
    state.phraseAttemptSeq = 0;
    clearAsrAttemptTimeout();
  }

  function makeCaptureSessionId(nowMs) {
    var ts = (typeof nowMs === "number" && isFinite(nowMs)) ? Math.round(nowMs) : Date.now();
    var rand = Math.floor(Math.random() * 1e6).toString(36);
    return "ptt-" + ts + "-" + rand;
  }

  /** Begin a fresh capture session: new id + reset all integrity counters. */
  function startCaptureSession(nowMs) {
    resetCaptureCounters();
    state.captureSessionId = makeCaptureSessionId(nowMs);
    log("capture_session_start", { captureSessionId: state.captureSessionId });
    return state.captureSessionId;
  }

  /**
   * Record per-chunk integrity METADATA for one SENT frame (sequence + checksum
   * + energy + peak; NO audio payload). Maintains exact running accumulators and
   * a capped meta ring buffer, and flags duplicate (replayed) non-silent frames.
   */
  function recordCaptureChunk(frame, energy, nowMs) {
    if (!state.captureSessionId) return null;
    var seq = state.captureChunkSeq;
    state.captureChunkSeq += 1;
    var checksum = frameChecksumPure(frame);
    var peak = framePeak(frame);
    if (state.captureFirstChunkAtMs === null) state.captureFirstChunkAtMs = nowMs;
    state.captureLastChunkAtMs = nowMs;
    if (energy < state.captureEnergyMin) state.captureEnergyMin = energy;
    if (energy > state.captureEnergyMax) state.captureEnergyMax = energy;
    state.captureEnergySum += energy;
    if (energy < CAPTURE_SILENCE_ENERGY_THRESHOLD) state.captureSilentCount += 1;
    if (peak >= CAPTURE_CLIPPING_PCM16_THRESHOLD) state.captureClipCount += 1;
    if (
      state.captureLastChecksum !== null &&
      checksum === state.captureLastChecksum &&
      energy >= CAPTURE_DUPLICATE_MIN_ENERGY
    ) {
      state.captureDuplicateSuspect += 1;
      if (state.captureDuplicateSuspect % 10 === 1) {
        log("capture_duplicate_frame_suspect", { count: state.captureDuplicateSuspect, seq: seq });
      }
    }
    state.captureLastChecksum = checksum;
    var meta = { seq: seq, tMs: nowMs, checksum: checksum, energy: Math.round(energy), peak: Math.round(peak) };
    state.captureMetas.push(meta);
    if (state.captureMetas.length > CAPTURE_META_MAX) state.captureMetas.shift();
    return meta;
  }

  // ---- Per-phrase PTT attempt ledger (WP phrase-attempt-recording-fix) ----

  /** Classify a resolved ASR transcript (mirror of liveMicCaptureIntegrityReport.ts). */
  function classifyAsrStatusPure(asrText, flags) {
    var degenerate = flags || detectDegenerateTextPure(asrText);
    if (degenerate.emptyFinal) return "empty";
    if (degenerate.repeatedCharRun || degenerate.repeatedTokenRun || degenerate.mostlyPunctuation) {
      return "degenerate";
    }
    return "received";
  }

  /** Stage the expected phrase used by the NEXT PTT press (from the UI input). */
  function setExpectedPhrase(text) {
    state.currentExpectedPhrase = typeof text === "string" ? text : "";
    return state.currentExpectedPhrase;
  }

  /** Stage the subjective verdict (pass/fail) applied to the next attempt. */
  function setSubjective(value) {
    state.currentSubjective = (value === "pass" || value === "fail") ? value : null;
    return state.currentSubjective;
  }

  function findPhraseAttempt(attemptId) {
    for (var i = 0; i < state.phraseAttempts.length; i++) {
      if (state.phraseAttempts[i].phraseAttemptId === attemptId) return state.phraseAttempts[i];
    }
    return null;
  }

  function clearAsrAttemptTimeout() {
    if (!asrAttemptTimeoutTimer) return;
    var clearT = (globalScope && typeof globalScope.clearTimeout === "function")
      ? globalScope.clearTimeout.bind(globalScope)
      : (typeof clearTimeout === "function" ? clearTimeout : null);
    if (clearT) clearT(asrAttemptTimeoutTimer);
    asrAttemptTimeoutTimer = null;
  }

  function scheduleAsrAttemptTimeout(attemptId) {
    clearAsrAttemptTimeout();
    var setT = (globalScope && typeof globalScope.setTimeout === "function")
      ? globalScope.setTimeout.bind(globalScope)
      : (typeof setTimeout === "function" ? setTimeout : null);
    // No timer facility (e.g. headless test sandbox): skip the bounded wait —
    // the attempt simply stays "awaiting" until a text_final resolves it or the
    // caller marks the timeout explicitly.
    if (!setT) return;
    asrAttemptTimeoutTimer = setT(function () {
      asrAttemptTimeoutTimer = null;
      if (state.pendingAsrAttemptId === attemptId) markPendingAsrTimeout();
    }, ASR_ATTEMPT_TIMEOUT_MS);
  }

  /**
   * Begin a new phrase attempt on PTT press: assign a fresh id, snapshot the
   * expected phrase + start time + first chunk seq, and reset per-phrase state.
   * If a prior attempt is somehow still active (rapid re-press), finalize it
   * first so nothing is lost.
   */
  function beginPhraseAttempt(opts) {
    opts = opts || {};
    if (state.activePhraseAttempt) finalizeActivePhraseAttempt();
    state.phraseAttemptSeq += 1;
    var expected = typeof opts.expectedPhrase === "string" ? opts.expectedPhrase : state.currentExpectedPhrase;
    var attempt = {
      phraseAttemptId: "ptt-" + state.phraseAttemptSeq,
      expectedPhrase: typeof expected === "string" ? expected : "",
      startedAt: Date.now(),
      endedAt: null,
      chunkFirstSeq: state.captureChunkSeq,
      chunkLastSeq: null,
      chunkCount: 0,
      chunksPerSec: null,
      spanMs: null,
      seqMonotonic: true,
      duplicateFrameSuspect: 0,
      duplicateFrameSuspicion: false,
      energy: { min: 0, max: 0, mean: 0 },
      clippingCount: 0,
      silenceRatio: null,
      asrText: "",
      asrFinalMs: null,
      asrStatus: "awaiting",
      degenerate: null,
      subjective: state.currentSubjective || null,
      notes: "",
      autoRecorded: false,
    };
    state.activePhraseAttempt = attempt;
    log("phrase_attempt_start", {
      phraseAttemptId: attempt.phraseAttemptId,
      expectedLength: attempt.expectedPhrase.length,
      chunkFirstSeq: attempt.chunkFirstSeq,
    });
    return attempt;
  }

  /**
   * Finalize the active phrase attempt: record end time + chunk window, derive
   * per-phrase capture integrity from this attempt's chunk slice, push it to the
   * ledger (append-only) and arm the bounded ASR wait. The attempt's asrStatus
   * stays "awaiting" until its text_final resolves it (or it times out).
   */
  function finalizeActivePhraseAttempt() {
    var attempt = state.activePhraseAttempt;
    if (!attempt) return null;
    state.activePhraseAttempt = null;
    attempt.endedAt = Date.now();
    attempt.chunkLastSeq = state.captureChunkSeq > attempt.chunkFirstSeq
      ? state.captureChunkSeq - 1
      : null;
    // Derive per-phrase integrity from this attempt's chunk window only.
    var slice = [];
    for (var i = 0; i < state.captureMetas.length; i++) {
      var m = state.captureMetas[i];
      if (m.seq >= attempt.chunkFirstSeq && (attempt.chunkLastSeq === null || m.seq <= attempt.chunkLastSeq)) {
        slice.push(m);
      }
    }
    var rep = deriveCaptureIntegrityReportPure(slice);
    attempt.chunkCount = rep.chunkCount;
    attempt.chunksPerSec = rep.chunksPerSec;
    attempt.spanMs = rep.spanMs;
    attempt.seqMonotonic = rep.seqMonotonic;
    attempt.duplicateFrameSuspect = rep.duplicateFrameSuspect;
    attempt.duplicateFrameSuspicion = rep.duplicateFrameSuspect > 0;
    attempt.energy = {
      min: Math.round(rep.energy.min),
      max: Math.round(rep.energy.max),
      mean: Math.round(rep.energy.mean),
    };
    attempt.clippingCount = rep.clippingCount;
    attempt.silenceRatio = rep.silenceRatio;
    attempt.asrStatus = "awaiting";
    state.phraseAttempts.push(attempt);
    if (state.phraseAttempts.length > 200) state.phraseAttempts.shift();
    // A previous attempt still awaiting its final is now superseded: flip it to
    // timeout (with a note) instead of leaving it "awaiting" forever — its
    // bounded timer would otherwise be silently replaced below.
    if (state.pendingAsrAttemptId && state.pendingAsrAttemptId !== attempt.phraseAttemptId) {
      var prevPending = findPhraseAttempt(state.pendingAsrAttemptId);
      state.pendingAsrAttemptId = null;
      clearAsrAttemptTimeout();
      if (prevPending && prevPending.asrStatus === "awaiting") {
        prevPending.asrStatus = "timeout";
        prevPending.degenerate = prevPending.degenerate || detectDegenerateTextPure("");
        prevPending.notes = prevPending.notes
          ? (prevPending.notes + " | superseded_by_next_attempt")
          : "superseded_by_next_attempt";
        log("phrase_attempt_asr_superseded", { phraseAttemptId: prevPending.phraseAttemptId });
      }
    }
    state.pendingAsrAttemptId = attempt.phraseAttemptId;
    log("phrase_attempt_end", {
      phraseAttemptId: attempt.phraseAttemptId,
      chunkFirstSeq: attempt.chunkFirstSeq,
      chunkLastSeq: attempt.chunkLastSeq,
      chunkCount: attempt.chunkCount,
    });
    scheduleAsrAttemptTimeout(attempt.phraseAttemptId);
    // A final that arrived while this attempt was still active belongs to it:
    // apply the stash now instead of waiting for a second final that never comes.
    if (state.pendingEarlyFinal) {
      var early = state.pendingEarlyFinal;
      state.pendingEarlyFinal = null;
      resolvePhraseAttemptAsr({ asrText: early.asrText });
    }
    return attempt;
  }

  /**
   * Recover a server final that arrived AFTER its attempt's bounded wait
   * expired (e.g. ASR/LLM/TTS slower than the window, or the tab was
   * throttled). Best-effort: attach the text to the MOST RECENT attempt that
   * timed out / is awaiting with no transcript, annotated as a late final, so
   * the evidence is never silently dropped.
   */
  function recoverLateAsrFinal(asrText) {
    for (var i = state.phraseAttempts.length - 1; i >= 0; i--) {
      var a = state.phraseAttempts[i];
      if ((a.asrStatus === "timeout" || a.asrStatus === "awaiting") && !a.asrText) {
        a.asrText = asrText;
        a.degenerate = detectDegenerateTextPure(asrText);
        a.asrStatus = classifyAsrStatusPure(asrText, a.degenerate);
        a.notes = a.notes ? (a.notes + " | late_final_after_timeout") : "late_final_after_timeout";
        a.autoRecorded = true;
        log("phrase_attempt_asr_late_recovered", {
          phraseAttemptId: a.phraseAttemptId,
          asrStatus: a.asrStatus,
          resultLength: asrText.length,
        });
        return a;
      }
    }
    log("phrase_attempt_asr_unmatched", { resultLength: asrText.length });
    return null;
  }

  /**
   * Resolve the pending phrase attempt with a server ASR final (auto-record).
   * Sets the transcript, degenerate flags and final status (received/empty/
   * degenerate). When NO attempt is pending:
   * - an attempt still ACTIVE (PTT held / mid-hold server finalize) stashes the
   *   final and applies it the moment that attempt finalizes;
   * - otherwise a non-empty final is recovered onto the most recent timed-out
   *   attempt (late final), so server replies are never silently dropped.
   */
  function resolvePhraseAttemptAsr(entry) {
    entry = entry || {};
    var asrText = typeof entry.asrText === "string"
      ? entry.asrText
      : (typeof entry.asrResult === "string" ? entry.asrResult : "");
    var attemptId = state.pendingAsrAttemptId;
    if (!attemptId) {
      if (state.activePhraseAttempt) {
        state.pendingEarlyFinal = { asrText: asrText, at: Date.now() };
        log("phrase_attempt_asr_early_stashed", { resultLength: asrText.length });
        return null;
      }
      if (asrText.trim().length > 0 && state.phraseAttempts.length > 0) {
        return recoverLateAsrFinal(asrText);
      }
      return null;
    }
    var attempt = findPhraseAttempt(attemptId);
    state.pendingAsrAttemptId = null;
    clearAsrAttemptTimeout();
    if (!attempt) return null;
    attempt.asrText = asrText;
    attempt.asrFinalMs = typeof entry.asrFinalMs === "number" ? entry.asrFinalMs : null;
    attempt.degenerate = detectDegenerateTextPure(asrText);
    attempt.asrStatus = classifyAsrStatusPure(asrText, attempt.degenerate);
    attempt.autoRecorded = true;
    log("phrase_attempt_asr_resolved", {
      phraseAttemptId: attempt.phraseAttemptId,
      asrStatus: attempt.asrStatus,
      resultLength: asrText.length,
    });
    return attempt;
  }

  /** Mark the pending attempt as a timeout when no text_final arrived in time. */
  function markPendingAsrTimeout() {
    var attemptId = state.pendingAsrAttemptId;
    if (!attemptId) return null;
    var attempt = findPhraseAttempt(attemptId);
    state.pendingAsrAttemptId = null;
    clearAsrAttemptTimeout();
    if (attempt && attempt.asrStatus === "awaiting") {
      attempt.asrStatus = "timeout";
      attempt.degenerate = attempt.degenerate || detectDegenerateTextPure("");
      log("phrase_attempt_asr_timeout", { phraseAttemptId: attempt.phraseAttemptId });
    }
    return attempt;
  }

  /**
   * Manually annotate a phrase attempt (the "Record ASR result" button is now a
   * supplement, NOT the only ingestion path). Adds notes / subjective to the
   * target attempt (by id, else the most recent). If the attempt has no ASR yet
   * (still awaiting / timed out) and a manual transcript is supplied, fill it.
   */
  function annotatePhraseAttempt(entry) {
    entry = entry || {};
    var attempt = entry.phraseAttemptId
      ? findPhraseAttempt(entry.phraseAttemptId)
      : state.phraseAttempts[state.phraseAttempts.length - 1];
    if (!attempt) return null;
    if (typeof entry.notes === "string" && entry.notes) {
      attempt.notes = attempt.notes ? (attempt.notes + " | " + entry.notes) : entry.notes;
    }
    if (entry.subjective === "pass" || entry.subjective === "fail") {
      attempt.subjective = entry.subjective;
    }
    var manualText = typeof entry.asrResult === "string" ? entry.asrResult : null;
    if (manualText && (attempt.asrStatus === "awaiting" || attempt.asrStatus === "timeout" || !attempt.asrText)) {
      attempt.asrText = manualText;
      attempt.degenerate = detectDegenerateTextPure(manualText);
      attempt.asrStatus = classifyAsrStatusPure(manualText, attempt.degenerate);
      attempt.manual = true;
      // If this attempt was still the pending one, manually filling it resolves
      // the wait — clear the pending id + bounded timeout so it is not later
      // flipped to "timeout".
      if (state.pendingAsrAttemptId === attempt.phraseAttemptId) {
        state.pendingAsrAttemptId = null;
        clearAsrAttemptTimeout();
      }
    }
    log("phrase_attempt_annotated", {
      phraseAttemptId: attempt.phraseAttemptId,
      subjective: attempt.subjective,
      notesLength: attempt.notes.length,
    });
    return attempt;
  }

  function getPhraseAttempts() {
    return state.phraseAttempts.slice();
  }

  /**
   * Enable/disable PTT baseline mode. When ON, forces push-to-talk and disables
   * playback (and thus playback-period barge-in) so mic capture is isolated.
   */
  function setPttBaselineMode(on) {
    state.pttBaselineMode = !!on;
    if (state.pttBaselineMode) {
      setMode("push_to_talk");
      if (state.playbackActive) setPlaybackActive(false);
    }
    log("ptt_baseline_mode", { enabled: state.pttBaselineMode });
    return state.pttBaselineMode;
  }

  /**
   * Manual ASR-baseline record (back-compat + manual补记). Phrase attempts are
   * now recorded AUTOMATICALLY per PTT press (begin/finalize + text_final
   * resolve). This entry point is a SUPPLEMENT:
   * - If a phrase attempt exists, annotate the most recent one (notes /
   *   subjective, and fill the transcript only when it is still missing).
   * - If NO phrase attempt exists yet (e.g. a pure manual run with no PTT),
   *   create a standalone manual attempt so the annotation still lands in
   *   `asr[]`. Text only — NO audio payload.
   */
  function recordAsrBaseline(entry) {
    entry = entry || {};
    if (state.phraseAttempts.length > 0 || entry.phraseAttemptId) {
      return annotatePhraseAttempt(entry);
    }
    var asrResult = typeof entry.asrResult === "string" ? entry.asrResult : "";
    state.phraseAttemptSeq += 1;
    var attempt = {
      phraseAttemptId: "ptt-" + state.phraseAttemptSeq,
      expectedPhrase: typeof entry.expectedPhrase === "string" ? entry.expectedPhrase : "",
      startedAt: Date.now(),
      endedAt: Date.now(),
      chunkFirstSeq: null,
      chunkLastSeq: null,
      chunkCount: 0,
      chunksPerSec: null,
      spanMs: null,
      seqMonotonic: true,
      duplicateFrameSuspect: 0,
      duplicateFrameSuspicion: false,
      energy: { min: 0, max: 0, mean: 0 },
      clippingCount: 0,
      silenceRatio: null,
      asrText: asrResult,
      asrFinalMs: typeof entry.asrFinalMs === "number" ? entry.asrFinalMs : null,
      asrStatus: classifyAsrStatusPure(asrResult),
      degenerate: detectDegenerateTextPure(asrResult),
      subjective: entry.subjective === "pass" || entry.subjective === "fail" ? entry.subjective : null,
      notes: typeof entry.notes === "string" ? entry.notes : "",
      autoRecorded: false,
      manual: true,
    };
    state.phraseAttempts.push(attempt);
    if (state.phraseAttempts.length > 200) state.phraseAttempts.shift();
    log("phrase_attempt_manual_recorded", {
      phraseAttemptId: attempt.phraseAttemptId,
      expectedLength: attempt.expectedPhrase.length,
      resultLength: asrResult.length,
      subjective: attempt.subjective,
      asrStatus: attempt.asrStatus,
    });
    return attempt;
  }

  /** Derive the live capture-integrity report from exact running accumulators. */
  function deriveCaptureReport() {
    var count = state.captureChunkSeq;
    var spanMs = (state.captureFirstChunkAtMs !== null && state.captureLastChunkAtMs !== null && count >= 2)
      ? state.captureLastChunkAtMs - state.captureFirstChunkAtMs
      : null;
    var chunksPerSec = (spanMs !== null && spanMs > 0) ? (count - 1) / (spanMs / 1000) : null;
    var silenceRatio = count > 0 ? state.captureSilentCount / count : null;
    return {
      chunkCount: count,
      chunksPerSec: chunksPerSec,
      seqMonotonic: state.captureSeqMonotonic,
      duplicateFrameSuspect: state.captureDuplicateSuspect,
      energy: {
        min: count > 0 && state.captureEnergyMin !== Infinity ? Math.round(state.captureEnergyMin) : 0,
        max: count > 0 && state.captureEnergyMax !== -Infinity ? Math.round(state.captureEnergyMax) : 0,
        mean: count > 0 ? Math.round(state.captureEnergySum / count) : 0,
      },
      clippingCount: state.captureClipCount,
      silenceRatio: silenceRatio,
      spanMs: spanMs,
    };
  }

  /** Aggregate degenerate flags across all ASR-baseline annotations + capture. */
  function aggregateDegenerateFlags(report) {
    var flags = {
      repeatedCharRun: false,
      repeatedTokenRun: false,
      mostlyPunctuation: false,
      emptyFinal: false,
      extremeChunkCount: report.chunkCount > CAPTURE_EXTREME_CHUNK_COUNT,
      duplicateFrameSuspicion: report.duplicateFrameSuspect > 0,
    };
    for (var i = 0; i < state.phraseAttempts.length; i++) {
      var d = state.phraseAttempts[i].degenerate || {};
      if (d.repeatedCharRun) flags.repeatedCharRun = true;
      if (d.repeatedTokenRun) flags.repeatedTokenRun = true;
      if (d.mostlyPunctuation) flags.mostlyPunctuation = true;
      if (d.emptyFinal) flags.emptyFinal = true;
    }
    return flags;
  }

  /**
   * Export the capture-integrity report as JSON. Contains ONLY metadata + ASR
   * transcript text by construction — NEVER raw audio / base64 / pcm16Base64.
   */
  function exportCaptureReport() {
    var report = deriveCaptureReport();
    return JSON.stringify({
      version: VERSION,
      captureSessionId: state.captureSessionId,
      gate: {
        liveMicPttBaselineV0: isLiveMicPttBaselineEnabled(globalScope),
        ownerContinuousVoiceV0: isEnabled(globalScope),
        playbackDisabled: state.pttBaselineMode,
        continuousDisabled: state.pttBaselineMode,
        mode: state.mode,
      },
      constraints: state.effectiveConstraints,
      audioContextSampleRate: state.audioContextSampleRate,
      micTrackSampleRate: state.micTrackSampleRate,
      frameSamples: FRAME_SAMPLES,
      frameMs: FRAME_MS,
      chunkCount: report.chunkCount,
      chunksPerSec: report.chunksPerSec,
      seqMonotonic: report.seqMonotonic,
      duplicateFrameSuspect: report.duplicateFrameSuspect,
      energy: report.energy,
      clippingCount: report.clippingCount,
      silenceRatio: report.silenceRatio,
      spanMs: report.spanMs,
      degenerateFlags: aggregateDegenerateFlags(report),
      // One entry per PTT phrase attempt (append-only ledger). Five PTT presses
      // produce five entries — never overwritten, never last-only.
      asr: state.phraseAttempts.slice(),
    }, null, 2);
  }

  function clearCaptureReport() {
    resetCaptureCounters();
    state.captureSessionId = null;
    log("capture_report_cleared", null);
  }

  function getCaptureState() {
    var report = deriveCaptureReport();
    return {
      pttBaselineMode: state.pttBaselineMode,
      captureSessionId: state.captureSessionId,
      audioContextSampleRate: state.audioContextSampleRate,
      micTrackSampleRate: state.micTrackSampleRate,
      chunkCount: report.chunkCount,
      chunksPerSec: report.chunksPerSec,
      seqMonotonic: report.seqMonotonic,
      duplicateFrameSuspect: report.duplicateFrameSuspect,
      energy: report.energy,
      clippingCount: report.clippingCount,
      silenceRatio: report.silenceRatio,
      spanMs: report.spanMs,
      asrCount: state.phraseAttempts.length,
      // Per-phrase attempt progress for the "Attempt N/5" UI hint.
      attemptCount: state.phraseAttempts.length,
      targetAttempts: PTT_BASELINE_TARGET_ATTEMPTS,
      activeAttempt: state.activePhraseAttempt ? state.activePhraseAttempt.phraseAttemptId : null,
      pendingAsrAttemptId: state.pendingAsrAttemptId,
      lastAttempt: lastPhraseAttemptSummary(),
    };
  }

  /** Compact summary of the most recent phrase attempt for the status line. */
  function lastPhraseAttemptSummary() {
    var a = state.phraseAttempts[state.phraseAttempts.length - 1];
    if (!a) return null;
    return {
      phraseAttemptId: a.phraseAttemptId,
      expectedPhrase: a.expectedPhrase,
      asrText: a.asrText,
      asrStatus: a.asrStatus,
      chunkCount: a.chunkCount,
    };
  }

  function getState() {
    return {
      capturing: state.capturing,
      mode: state.mode,
      pttHeld: state.pttHeld,
      playbackActive: state.playbackActive,
      energyThreshold: state.energyThreshold,
      framesSent: state.framesSent,
      framesSuppressed: state.framesSuppressed,
      bargeInCommitted: state.bargeInCommitted,
      chunksAfterBargeIn: state.chunksAfterBargeIn,
      playbackStartedAtMs: state.playbackStartedAtMs,
      lastBargeCommitAtMs: state.lastBargeCommitAtMs,
      playbackBargeInThreshold: state.playbackBargeInThreshold,
      falseBargeSuppressedCount: state.falseBargeSuppressedCount,
      activeTurnId: state.activeTurnId,
      activeGeneration: state.activeGeneration,
      playingTurnId: state.playingTurnId,
      playingGeneration: state.playingGeneration,
      effectiveConstraints: state.effectiveConstraints,
      pttBaselineMode: state.pttBaselineMode,
      captureSessionId: state.captureSessionId,
      captureChunkCount: state.captureChunkSeq,
      captureDuplicateSuspect: state.captureDuplicateSuspect,
      audioContextSampleRate: state.audioContextSampleRate,
      micTrackSampleRate: state.micTrackSampleRate,
      playbackArmed: state.playbackArmed,
      pendingPlayback: state.pendingPlayback ? Object.assign({}, state.pendingPlayback) : null,
      currentPresenceMicroResponseRecord: state.currentPresenceMicroResponseRecord ? Object.assign({}, state.currentPresenceMicroResponseRecord) : null,
      lastPlaybackFailure: state.lastPlaybackFailure ? Object.assign({}, state.lastPlaybackFailure) : null,
    };
  }

  /**
   * Update playback state from a server message so the no-self-trigger guard
   * knows when JOI is speaking. Mirrors the v0 dev-loop's stop_playback consume.
   */
  function onServerMessage(msg) {
    if (!msg || !msg.type) return { handled: false };
    if (msg.type === "debug_snapshot") {
      var snapshotResult = updateTurnTranscriptsFromSnapshot(msg);
      return { handled: snapshotResult.updated, transcriptCount: snapshotResult.count, reason: "debug_snapshot" };
    }
    if (msg.type === "turn_finished") {
      updateTurnDiagnosticFromTurnFinishedMessage(msg);
      upsertTurnTranscript(transcriptEntryFromTurnFinishedMessage(msg));
      var payload = msg.payload || {};
      var transcript = payload.transcript || {};
      var userFinal = stringOrEmpty(transcript.text_final) || stringOrEmpty(transcript.text_partial) || stringOrEmpty(payload.userText);
      var assistantText = stringOrEmpty(payload.assistantText);
      var gate = evaluateMinContentGatePure(userFinal);
      if (!assistantText && gate.suppress) {
        recordMinContentDiagnostic(payload.turnId || payload.turn_id || msg.turnId || msg.turn_id, {
          reason: payload.minContentSuppressionReason || payload.min_content_reason || gate.reason,
          length: gate.normalized.length,
          core_length: gate.core.length,
          asrTiming: transcript.asrTiming,
          asrErrorClass: payload.asrErrorClass,
          asrAbortDetected: payload.asrAbortDetected,
          asrTimeoutDetected: payload.asrTimeoutDetected,
          asrEmptyAfterFailure: payload.asrEmptyAfterFailure,
          asrAttempted: payload.asrAttempted,
          asrRequestStarted: payload.asrRequestStarted,
          asrRequestCompleted: payload.asrRequestCompleted,
        }, timestampFromMessage(msg));
      }
    }
    if (msg.type === "event") {
      updateTurnDiagnosticFromEventMessage(msg);
    }
    if (msg.type === "state_changed") {
      var to = msg.payload && msg.payload.to ? msg.payload.to : null;
      var speaking = to === "speaking" || to === "speaking_yielding";
      setPlaybackActive(speaking);
      return { handled: true, playbackActive: speaking, reason: "state:" + to };
    }
    if (msg.type === "stop_playback" || msg.type === "turn_finished") {
      var wasPlaying = state.playbackActive;
      if (msg.type === "stop_playback") {
        cancelCurrentPresenceMicroResponsePlayback("stop_playback");
      }
      setPlaybackActive(false);
      log("client_barge_in_stop", { type: msg.type });
      if (msg.type === "stop_playback" && wasPlaying) {
        latencyMark("barge_in_commit");
      }
      return { handled: true, playbackActive: false, reason: msg.type };
    }
    return { handled: false };
  }

  /**
   * Combined capture gate (mirror of evaluateCaptureGate). Decides whether the
   * given frame should be uplinked.
   */
  function evaluateGate(energy) {
    if (state.mode === "push_to_talk") {
      return state.pttHeld
        ? { send: true, reason: "push_to_talk_held" }
        : { send: false, reason: "push_to_talk_released" };
    }
    var above = energy >= state.energyThreshold;
    // No-self-trigger guard: while JOI is speaking, only sustained live speech
    // (above threshold) is forwarded; ambient/playback bleed is suppressed.
    if (state.playbackActive && !above) {
      return { send: false, reason: "self_trigger_suppressed" };
    }
    if (state.playbackActive && above) {
      return { send: true, reason: "live_speech_barge_in_accept" };
    }
    // When JOI is NOT speaking, stream every frame (including silence) so the
    // server's frame-driven VAD (silenceMsToEnd) can detect end-of-speech and
    // finalize the turn. Gating silence off here would leave the turn open and
    // ASR would never finalize (no response).
    return above
      ? { send: true, reason: "continuous_above_threshold" }
      : { send: true, reason: "continuous_stream_silence" };
  }

  /**
   * Process a block of Float32 mic samples: downsample, frame, gate, and emit.
   * Exposed (also used by tests) so capture does not require a real AudioContext.
   */
  function handleSamples(float32, inputSampleRate, nowMsOverride) {
    if (!state.capturing && !this) { /* allow direct test calls */ }
    var nowMs = (typeof nowMsOverride === "number") ? nowMsOverride : latencyNowMs();
    var down = downsampleTo24kMonoPcm16(float32, inputSampleRate);
    // carry remainder across calls
    var merged;
    if (state.remainder.length > 0) {
      merged = new Int16Array(state.remainder.length + down.length);
      merged.set(state.remainder, 0);
      merged.set(down, state.remainder.length);
    } else {
      merged = down;
    }
    var off = 0;
    var emitted = 0;
    for (; off + FRAME_SAMPLES <= merged.length; off += FRAME_SAMPLES) {
      var frame = merged.subarray(off, off + FRAME_SAMPLES);
      var energy = frameEnergy(frame);
      // Live barge-in detection runs on RAW energy regardless of the send gate
      // or capture mode, so Owner speech is detected even while JOI is playing.
      // Capture is NEVER muted during playback; only silence/bleed is ignored.
      if (state.playbackActive) {
        // Echo-aware barge-in (D): grace period at onset, higher playback
        // threshold, sustained frames-to-commit, post-commit cooldown. Real
        // sustained Owner speech still commits; residual playback bleed does not.
        var msSinceStart = (typeof state.playbackStartedAtMs === "number") ? (nowMs - state.playbackStartedAtMs) : null;
        var msSinceCommit = (typeof state.lastBargeCommitAtMs === "number") ? (nowMs - state.lastBargeCommitAtMs) : null;
        var bi = evaluateEchoAwareBargeInPure({
          playbackActive: true,
          energy: energy,
          baseThreshold: state.energyThreshold,
          consecutiveAbove: state.bargeInConsecutive,
          msSincePlaybackStart: msSinceStart,
          msSinceLastCommit: msSinceCommit,
          playbackThresholdOverride: state.playbackBargeInThreshold,
        });
        state.bargeInConsecutive = bi.consecutiveAbove;
        if (bi.state === "candidate" && bi.consecutiveAbove === 1) {
          log("barge_in_candidate", { energy: Math.round(energy), threshold: Math.round(bi.effectiveThreshold) });
          latencyMark("barge_in_candidate");
        }
        // Observable "false barge-in suppressed": a frame above the BASE speech
        // threshold the guard declined to commit (grace / cooldown / below the
        // higher playback threshold). Sampled to avoid flooding the log.
        if (bi.suppressedFalseBarge && !state.bargeInCommitted) {
          state.falseBargeSuppressedCount++;
          if (state.falseBargeSuppressedCount % 25 === 1) {
            log("false_barge_in_suppressed", {
              reason: bi.reason,
              energy: Math.round(energy),
              threshold: Math.round(bi.effectiveThreshold),
              count: state.falseBargeSuppressedCount,
            });
          }
        }
        if (bi.commit && !state.bargeInCommitted) {
          state.bargeInCommitted = true;
          state.lastBargeCommitAtMs = nowMs;
          log("barge_in_commit", { energy: Math.round(energy), threshold: Math.round(bi.effectiveThreshold) });
          latencyMark("barge_in_commit");
          log("playback_stop", { reason: "owner_live_barge_in" });
          setPlaybackActive(false);
          if (typeof state.onBargeIn === "function") {
            try { state.onBargeIn({ reason: "owner_live_barge_in" }); } catch (_e) { /* defensive */ }
          }
        }
      }
      var gate = evaluateGate(energy);
      if (gate.send) {
        if (gate.reason === "live_speech_barge_in_accept") {
          // First sustained live-speech frame during JOI playback: a barge-in
          // candidate (the server decides whether it commits to stop_playback).
          latencyMark("barge_in_candidate");
        }
        if (state.bargeInCommitted) {
          state.chunksAfterBargeIn++;
          if (state.chunksAfterBargeIn % 25 === 1) {
            log("chunks_sent_after_barge_in", { count: state.chunksAfterBargeIn });
          }
          // Post-barge hygiene: never let the post-barge counter grow unbounded.
          // If no new turn was registered within the window, close it.
          if (state.chunksAfterBargeIn >= POST_BARGE_MAX_FRAMES) {
            state.bargeInCommitted = false;
            state.chunksAfterBargeIn = 0;
            log("post_barge_window_closed", { reason: "max_frames" });
          }
        }
        state.framesSent++;
        emitted++;
        // Capture-integrity metadata for the frame actually sent into ASR
        // (Docs/194). Metadata only — checksum/energy/peak, never audio payload.
        recordCaptureChunk(frame, energy, nowMs);
        if (typeof state.onFrame === "function") {
          state.onFrame({
            pcm16Base64: int16ToBase64(frame),
            sampleRate: TARGET_SAMPLE_RATE,
            channels: 1,
            frameMs: FRAME_MS,
          });
        }
      } else {
        state.framesSuppressed++;
        if (gate.reason === "self_trigger_suppressed") {
          // Sample the suppression in the log to avoid flooding.
          if (state.framesSuppressed % 25 === 1) {
            log("self_trigger_suppressed", { framesSuppressed: state.framesSuppressed });
          }
        }
      }
    }
    state.remainder = merged.slice(off);
    return { emitted: emitted };
  }

  /**
   * Start live-mic capture. Requires the dev flag to be enabled. getUserMedia
   * and AudioContext are injectable for tests (opts.mediaDevices,
   * opts.audioContextFactory). Returns a promise resolving to a status object.
   */
  function start(opts) {
    opts = opts || {};
    var win = opts.win || globalScope;
    // Capture may start under the owner-continuous gate OR the PTT-baseline gate.
    if (!isEnabled(win) && !isLiveMicPttBaselineEnabled(win)) {
      return Promise.resolve({ started: false, reason: "flag_off" });
    }
    // Single capture-session invariant (Docs/194): starting the mic again must
    // first CLOSE the old tracks / processor / AudioContext so there is never a
    // second concurrent capture/uplink instance.
    if (state.capturing) {
      log("capture_session_replaced", { previousCaptureSessionId: state.captureSessionId });
      stop();
    }
    if (opts.pttBaseline) setPttBaselineMode(true);
    var mediaDevices = opts.mediaDevices
      || (win && win.navigator && win.navigator.mediaDevices)
      || (globalScope && globalScope.navigator && globalScope.navigator.mediaDevices);
    if (!mediaDevices || typeof mediaDevices.getUserMedia !== "function") {
      log("mic_error", { reason: "no_getusermedia" });
      return Promise.resolve({ started: false, reason: "no_getusermedia" });
    }
    if (opts.mode) setMode(opts.mode);
    if (typeof opts.onFrame === "function") state.onFrame = opts.onFrame;
    if (typeof opts.onBargeIn === "function") state.onBargeIn = opts.onBargeIn;
    var constraints = getConstraints();
    log("mic_start_request", { constraints: constraints });
    return Promise.resolve(mediaDevices.getUserMedia(constraints)).then(function (stream) {
      state.stream = stream;
      state.capturing = true;
      state.remainder = new Int16Array(0);
      // record effective constraints when the browser exposes them
      try {
        var tracks = stream.getAudioTracks ? stream.getAudioTracks() : [];
        if (tracks[0] && typeof tracks[0].getSettings === "function") {
          state.effectiveConstraints = tracks[0].getSettings();
          state.micTrackSampleRate = (state.effectiveConstraints && typeof state.effectiveConstraints.sampleRate === "number")
            ? state.effectiveConstraints.sampleRate
            : null;
        }
      } catch (_e) { /* settings not available */ }
      // Begin a fresh capture-integrity session (Docs/194): new id + reset
      // counters so each Start mic is measured independently.
      startCaptureSession(latencyNowMs());
      // wire WebAudio capture (skipped when no factory is available, e.g. tests)
      var ctxFactory = opts.audioContextFactory
        || (win && (win.AudioContext || win.webkitAudioContext))
        || (globalScope && (globalScope.AudioContext || globalScope.webkitAudioContext));
      if (ctxFactory) {
        try {
          // Request the AudioContext at the ASR target rate so the browser's
          // high-quality resampler produces 24kHz directly (the downsampler
          // then passes through). Falls back to the default rate if the browser
          // rejects the option; the naive 2:1 path would otherwise alias and
          // degrade ASR accuracy.
          var ctx;
          if (typeof ctxFactory === "function") {
            try {
              ctx = new ctxFactory({ sampleRate: TARGET_SAMPLE_RATE });
            } catch (_rateErr) {
              ctx = new ctxFactory();
            }
          } else {
            ctx = ctxFactory;
          }
          state.context = ctx;
          state.audioContextSampleRate = (ctx && typeof ctx.sampleRate === "number") ? ctx.sampleRate : null;
          state.source = ctx.createMediaStreamSource(stream);
          state.node = ctx.createScriptProcessor
            ? ctx.createScriptProcessor(4096, 1, 1)
            : null;
          if (state.node) {
            var inRate = ctx.sampleRate || 48000;
            state.node.onaudioprocess = function (ev) {
              if (!state.capturing) return;
              var ch = ev.inputBuffer.getChannelData(0);
              handleSamples(ch, inRate);
            };
            state.source.connect(state.node);
            state.node.connect(ctx.destination);
          }
        } catch (err) {
          log("audio_context_error", { message: String(err && err.message ? err.message : err) });
        }
      }
      armPlayback({ source: "start_mic" });
      log("mic_start", { effectiveConstraints: state.effectiveConstraints, mode: state.mode });
      return { started: true, reason: "capturing", effectiveConstraints: state.effectiveConstraints };
    }).catch(function (err) {
      log("mic_error", { reason: "getusermedia_rejected", message: String(err && err.message ? err.message : err) });
      return { started: false, reason: "getusermedia_rejected" };
    });
  }

  /** Stop capture and release the mic. */
  function stop() {
    if (state.node) {
      try { state.node.disconnect(); } catch (_e) {}
      try { state.node.onaudioprocess = null; } catch (_e) {}
    }
    if (state.source) {
      try { state.source.disconnect(); } catch (_e) {}
    }
    if (state.context && typeof state.context.close === "function") {
      try { state.context.close(); } catch (_e) {}
    }
    if (state.stream && typeof state.stream.getTracks === "function") {
      try {
        state.stream.getTracks().forEach(function (t) {
          if (t && typeof t.stop === "function") t.stop();
        });
      } catch (_e) {}
    }
    state.capturing = false;
    state.stream = null;
    state.context = null;
    state.node = null;
    state.source = null;
    state.pttHeld = false;
    state.remainder = new Int16Array(0);
    // Stop-mic while an attempt is still active (PTT held / never released):
    // finalize it so the press still lands in the ledger.
    finalizeActivePhraseAttempt();
    log("mic_stop", null);
    return { stopped: true };
  }

  var api = {
    version: VERSION,
    envGate: WINDOW_GATE,
    targetSampleRate: TARGET_SAMPLE_RATE,
    frameSamples: FRAME_SAMPLES,
    isEnabled: isEnabled,
    isTtsStreamingVerticalSliceEnabled: isTtsStreamingVerticalSliceEnabled,
    getTtsStreamingVerticalSliceState: function () { return Object.assign({}, readTtsStreamingVerticalSliceState(globalScope)); },
    isPresenceMicroResponseAudibleLaneEnabled: isPresenceMicroResponseAudibleLaneEnabled,
    getConstraints: getConstraints,
    start: start,
    stop: stop,
    setMode: setMode,
    setPttHeld: setPttHeld,
    setEnergyThreshold: setEnergyThreshold,
    setPlaybackActive: setPlaybackActive,
    setPlaybackBargeInThreshold: setPlaybackBargeInThreshold,
    setOnBargeIn: setOnBargeIn,
    onServerMessage: onServerMessage,
    handleSamples: handleSamples,
    evaluateGate: evaluateGate,
    evaluateLiveBargeIn: evaluateLiveBargeIn,
    evaluateEchoAwareBargeIn: evaluateEchoAwareBargeInPure,
    bargeInRequiredFrames: BARGE_IN_REQUIRED_FRAMES,
    playbackBargeInGraceMs: PLAYBACK_BARGE_IN_GRACE_MS,
    playbackBargeInFramesToCommit: PLAYBACK_BARGE_IN_FRAMES_TO_COMMIT,
    playbackBargeInEnergyMultiplier: PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER,
    bargeInCooldownMs: BARGE_IN_COOLDOWN_MS,
    isCapturing: isCapturing,
    getState: getState,
    // active voice-turn / generation playback guard + min-content gate (B+C)
    registerVoiceTurn: registerVoiceTurn,
    evaluatePlaybackTurnGuard: evaluatePlaybackTurnGuard,
    recordPlaybackStale: recordPlaybackStale,
    armPlayback: armPlayback,
    isPlaybackArmed: isPlaybackArmed,
    recordPlaybackReady: recordPlaybackReady,
    recordPlaybackArtifactMissing: recordPlaybackArtifactMissing,
    recordPlaybackArtifactNotExpected: recordPlaybackArtifactNotExpected,
    recordPlaybackStart: recordPlaybackStart,
    recordPlaybackEnd: recordPlaybackEnd,
    recordPlaybackRejected: recordPlaybackRejected,
    attemptAutoplay: attemptAutoplay,
    recordSegmentPlaybackReady: recordSegmentPlaybackReady,
    recordSegmentPlaybackAttempt: recordSegmentPlaybackAttempt,
    recordSegmentPlaybackStart: recordSegmentPlaybackStart,
    recordSegmentPlaybackEnd: recordSegmentPlaybackEnd,
    flushEarlyTtsPlaybackTruthQueue: flushEarlyTtsPlaybackTruthQueue,
    getEarlyTtsPlaybackTruthQueueState: getEarlyTtsPlaybackTruthQueueState,
    setEarlyTtsPlaybackTruthReporterForTests: setEarlyTtsPlaybackTruthReporterForTests,
    recordSegmentPlaybackCanceled: recordSegmentPlaybackCanceled,
    recordPresenceMicroResponsePlaybackRequest: recordPresenceMicroResponsePlaybackRequest,
    recordPresenceMicroResponsePlaybackAttempt: recordPresenceMicroResponsePlaybackAttempt,
    recordPresenceMicroResponsePlaybackStart: recordPresenceMicroResponsePlaybackStart,
    recordPresenceMicroResponsePlaybackEnd: recordPresenceMicroResponsePlaybackEnd,
    recordPresenceMicroResponsePlaybackCanceled: recordPresenceMicroResponsePlaybackCanceled,
    playPresenceMicroResponseAudio: playPresenceMicroResponseAudio,
    cancelCurrentPresenceMicroResponsePlayback: cancelCurrentPresenceMicroResponsePlayback,
    getPresenceMicroResponsePlaybackRecords: function () { return allPresenceMicroResponsePlaybackRecords(); },
    hasSegmentPlaybackForTurn: hasSegmentPlaybackForTurn,
    hasPendingOrActiveSegmentPlaybackForTurn: hasPendingOrActiveSegmentPlaybackForTurn,
    recordFinalArtifactDeferredForSegment: recordFinalArtifactDeferredForSegment,
    getSegmentPlaybackRecords: function () { return allSegmentPlaybackRecords(); },
    evaluateMinContent: evaluateMinContent,
    getPlaybackRecords: function () { return playbackRecords.slice(); },
    getTurnTranscripts: getTurnTranscripts,
    getLatencyTurnTimelines: buildLatencyTurnTimelines,
    exportLog: exportLog,
    exportTranscriptLog: exportTranscriptLog,
    recordDebugEvent: recordDebugEvent,
    clearLog: clearLog,
    // ---- Live-Mic PTT Capture-Integrity Baseline (Docs/194) ----
    liveMicPttBaselineWindowGate: LIVE_MIC_PTT_BASELINE_WINDOW_GATE,
    isLiveMicPttBaselineEnabled: isLiveMicPttBaselineEnabled,
    setPttBaselineMode: setPttBaselineMode,
    recordAsrBaseline: recordAsrBaseline,
    // ---- per-phrase PTT attempt ledger ----
    setExpectedPhrase: setExpectedPhrase,
    setSubjective: setSubjective,
    beginPhraseAttempt: beginPhraseAttempt,
    finalizePhraseAttempt: finalizeActivePhraseAttempt,
    resolvePhraseAttemptAsr: resolvePhraseAttemptAsr,
    markPendingAsrTimeout: markPendingAsrTimeout,
    annotatePhraseAttempt: annotatePhraseAttempt,
    getPhraseAttempts: getPhraseAttempts,
    classifyAsrStatus: classifyAsrStatusPure,
    asrAttemptTimeoutMs: ASR_ATTEMPT_TIMEOUT_MS,
    pttBaselineTargetAttempts: PTT_BASELINE_TARGET_ATTEMPTS,
    recordCaptureChunk: recordCaptureChunk,
    deriveCaptureReport: deriveCaptureReport,
    exportCaptureReport: exportCaptureReport,
    clearCaptureReport: clearCaptureReport,
    getCaptureState: getCaptureState,
    // pure mirrors (also used by tests)
    frameChecksum: frameChecksumPure,
    framePeak: framePeak,
    deriveCaptureIntegrityReport: deriveCaptureIntegrityReportPure,
    detectDegenerateText: detectDegenerateTextPure,
    // dev-only latency instrumentation (default-off; see latencyApi)
    latency: latencyApi,
    // exposed for tests / mirrors
    downsampleTo24kMonoPcm16: downsampleTo24kMonoPcm16,
    frameEnergy: frameEnergy,
    // Always false: this module never enables production/default playback.
    productionPlaybackEnabled: false,
  };

  if (globalScope) {
    globalScope.__joiOwnerContinuousVoice__ = api;
    globalScope.__joiRealtimeLatency__ = latencyApi;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : this);
